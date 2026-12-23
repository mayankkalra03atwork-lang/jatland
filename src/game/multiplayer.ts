import type { MqttClient } from 'mqtt';
import {
  COORD_LIMIT,
  ChatMessage,
  ClientToServerMessage,
  MultiplayerTransport,
  RemotePlayerState,
  ServerToClientMessage,
  clampCoord,
  getRelayTopicPrefix,
  isKnownStaticHost,
  sanitizeChatText,
  sanitizePlayerName,
  sanitizeRoomCode,
  sanitizeVehicleKind,
} from './multiplayerProtocol';
import { VehicleKind } from './types';

export interface MultiplayerCallbacks {
  onStatusChange: (
    connected: boolean,
    room: string,
    playerCount: number,
    latencyMs: number | null,
    transport: MultiplayerTransport,
  ) => void;
  onPlayersSync: (players: RemotePlayerState[]) => void;
  onPlayerJoined: (player: RemotePlayerState) => void;
  onPlayerLeft: (playerId: string, name: string) => void;
  onPlayerState: (player: RemotePlayerState) => void;
  onChatHistory: (messages: ChatMessage[]) => void;
  onChatMessage: (message: ChatMessage) => void;
  onRemoteHorn: (playerId: string, x: number, z: number) => void;
}

type JoinPayload = Omit<Extract<ClientToServerMessage, { type: 'join' }>, 'type'>;

type RelayEventPayload =
  | { t: 'join'; p: RemotePlayerState }
  | { t: 'hello'; to: string; p: RemotePlayerState }
  | { t: 'leave'; id: string; name: string }
  | { t: 'horn'; id: string; x: number; z: number }
  | { t: 'ping'; id: string; ts: number }
  | { t: 'pong'; to: string; ts: number };

const RELAY_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];

const PEER_STALE_MS = 14000;

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private mqttClient: MqttClient | null = null;
  private relayBrokerIndex = 0;
  private relayPrefix = getRelayTopicPrefix('SOUTH-DELHI-1');
  private relaySeenAt = new Map<string, number>();
  private relayNames = new Map<string, string>();
  private relayLastStateSent = 0;
  private relayLastStateObj: RemotePlayerState | null = null;
  private seenChatIds = new Set<string>();
  private staleInterval: number | null = null;

  private callbacks: MultiplayerCallbacks;
  private disposed = false;
  private reconnectTimer: number | null = null;
  private pingInterval: number | null = null;
  private selfId = `jat_${Math.random().toString(36).slice(2, 10)}`;
  private connected = false;
  private transport: MultiplayerTransport = 'offline';
  private room = 'SOUTH-DELHI-1';
  private remotePeerIds = new Set<string>();
  private latencyMs: number | null = null;
  private joinPayload: JoinPayload | null = null;
  private hasEverConnectedWs = false;
  private failedWsAttempts = 0;

  constructor(callbacks: MultiplayerCallbacks) {
    this.callbacks = callbacks;
  }

  public connect(joinInfo: JoinPayload): void {
    const nextRoom = sanitizeRoomCode(joinInfo.room);
    const normalizedJoin: JoinPayload = {
      ...joinInfo,
      room: nextRoom,
      name: sanitizePlayerName(joinInfo.name),
    };
    const roomChanged = this.room !== nextRoom;
    this.joinPayload = normalizedJoin;
    this.room = nextRoom;
    this.relayPrefix = getRelayTopicPrefix(nextRoom);

    if (this.disposed) return;

    if (roomChanged) {
      this.teardownConnections();
      this.remotePeerIds.clear();
      this.relaySeenAt.clear();
      this.relayNames.clear();
      this.seenChatIds.clear();
      this.callbacks.onPlayersSync([]);
      this.callbacks.onChatHistory([]);
      this.hasEverConnectedWs = false;
      this.failedWsAttempts = 0;
      this.emitStatus();
    }

    // Reuse active WS connection when staying in the same room
    if (this.ws && this.ws.readyState === WebSocket.OPEN && !roomChanged) {
      this.sendWs({ type: 'join', ...normalizedJoin });
      return;
    }
    if (this.ws && this.ws.readyState === WebSocket.CONNECTING && !roomChanged) {
      return;
    }

    // Reuse active WSS Relay connection when staying in the same room
    if (this.transport === 'relay' && this.connected && this.mqttClient && !roomChanged) {
      const state = this.makeStateFromJoin(this.selfId, normalizedJoin);
      this.relayLastStateObj = state;
      this.publishRelay(`${this.relayPrefix}/ev`, { t: 'join', p: state } satisfies RelayEventPayload);
      this.publishRelay(`${this.relayPrefix}/st`, state);
      return;
    }

    const customWsUrl = (import.meta as { env?: { VITE_WS_URL?: string } }).env?.VITE_WS_URL?.trim();
    const forceRelay =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('relay') === '1';
    const staticHost =
      typeof window !== 'undefined' &&
      !customWsUrl &&
      isKnownStaticHost(window.location.hostname);

    if (forceRelay || staticHost) {
      void this.connectRelay(normalizedJoin);
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = customWsUrl || `${proto}//${window.location.host}/ws`;
    this.connectWebSocket(url, normalizedJoin, Boolean(customWsUrl));
  }

  private connectWebSocket(url: string, joinInfo: JoinPayload, strictWsOnly: boolean): void {
    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        if (this.disposed || this.ws !== ws) {
          ws.close();
          return;
        }
        this.connected = true;
        this.transport = 'ws';
        this.hasEverConnectedWs = true;
        this.failedWsAttempts = 0;
        if (this.joinPayload) {
          this.sendWs({ type: 'join', ...this.joinPayload });
        }
        this.startPingLoop();
        this.emitStatus();
      };

      ws.onmessage = (event) => {
        let msg: ServerToClientMessage;
        try {
          msg = JSON.parse(String(event.data)) as ServerToClientMessage;
        } catch {
          return;
        }
        this.handleServerMessage(msg);
      };

      ws.onclose = () => {
        if (this.ws !== ws) return;
        const wasConnected = this.connected;
        this.connected = false;
        this.ws = null;
        this.stopPingLoop();
        if (!wasConnected && !this.hasEverConnectedWs) {
          this.failedWsAttempts += 1;
        }
        this.transport = 'offline';
        this.emitStatus();

        if (this.disposed) return;

        // Immediately switch to Cloud WSS Relay if this host has no /ws backend
        if (!strictWsOnly && !this.hasEverConnectedWs && this.failedWsAttempts >= 1) {
          if (this.joinPayload) {
            void this.connectRelay(this.joinPayload);
          }
          return;
        }

        if (!this.reconnectTimer) {
          this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            if (this.joinPayload && !this.disposed) {
              this.connectWebSocket(url, this.joinPayload, strictWsOnly);
            }
          }, 2200);
        }
      };

      ws.onerror = () => {
        // Handled cleanly in onclose
      };
    } catch {
      if (!strictWsOnly) {
        void this.connectRelay(joinInfo);
      }
    }
  }

  private async connectRelay(joinInfo: JoinPayload): Promise<void> {
    if (this.disposed) return;
    this.teardownRelay();

    let mqttMod: typeof import('mqtt');
    try {
      mqttMod = await import('mqtt');
    } catch {
      this.transport = 'offline';
      this.connected = false;
      this.emitStatus();
      return;
    }

    if (this.disposed) return;
    const brokerUrl = RELAY_BROKERS[this.relayBrokerIndex % RELAY_BROKERS.length];
    const prefix = this.relayPrefix;
    const clientId = `sdncr_${this.selfId}_${Math.random().toString(36).slice(2, 5)}`;

    const client = mqttMod.default.connect(brokerUrl, {
      clientId,
      clean: true,
      connectTimeout: 6000,
      reconnectPeriod: 2500,
      keepalive: 25,
      will: {
        topic: `${prefix}/ev`,
        payload: JSON.stringify({
          t: 'leave',
          id: this.selfId,
          name: sanitizePlayerName(joinInfo.name),
        } satisfies RelayEventPayload),
        qos: 0,
        retain: false,
      },
    });
    this.mqttClient = client;
    let openedOnce = false;

    const failoverTimer = window.setTimeout(() => {
      if (this.disposed || this.mqttClient !== client || openedOnce) return;
      this.relayBrokerIndex = (this.relayBrokerIndex + 1) % RELAY_BROKERS.length;
      if (this.joinPayload) {
        void this.connectRelay(this.joinPayload);
      }
    }, 6500);

    client.on('connect', () => {
      if (this.disposed || this.mqttClient !== client) {
        client.end(true);
        return;
      }
      openedOnce = true;
      window.clearTimeout(failoverTimer);
      this.connected = true;
      this.transport = 'relay';
      this.remotePeerIds.clear();
      this.relaySeenAt.clear();
      this.relayNames.clear();

      client.subscribe(`${prefix}/+`, { qos: 0 }, () => {
        if (this.disposed || this.mqttClient !== client) return;
        const selfState = this.makeStateFromJoin(this.selfId, this.joinPayload ?? joinInfo);
        this.relayLastStateObj = selfState;
        this.publishRelay(`${prefix}/ev`, { t: 'join', p: selfState } satisfies RelayEventPayload);
        this.publishRelay(`${prefix}/st`, selfState);
      });

      this.startPingLoop();
      this.startStaleSweep();
      this.emitStatus();
    });

    client.on('message', (topic, payload) => {
      if (this.disposed || this.mqttClient !== client) return;
      let parsed: unknown;
      try {
        parsed = JSON.parse(payload.toString());
      } catch {
        return;
      }
      if (!parsed || typeof parsed !== 'object') return;

      if (topic === `${prefix}/st`) {
        const s = this.sanitizeIncomingState(parsed as Partial<RemotePlayerState>);
        if (!s || s.id === this.selfId) return;
        const isNew = !this.remotePeerIds.has(s.id);
        this.remotePeerIds.add(s.id);
        this.relaySeenAt.set(s.id, Date.now());
        this.relayNames.set(s.id, s.name);
        if (isNew) {
          this.callbacks.onPlayerJoined(s);
          this.emitStatus();
        } else {
          this.callbacks.onPlayerState(s);
        }
      } else if (topic === `${prefix}/ev`) {
        const ev = parsed as RelayEventPayload;
        if (ev.t === 'join' && ev.p) {
          const s = this.sanitizeIncomingState(ev.p);
          if (!s || s.id === this.selfId) return;
          const isNew = !this.remotePeerIds.has(s.id);
          this.remotePeerIds.add(s.id);
          this.relaySeenAt.set(s.id, Date.now());
          this.relayNames.set(s.id, s.name);
          if (isNew) {
            this.callbacks.onPlayerJoined(s);
            this.emitStatus();
          } else {
            this.callbacks.onPlayerState(s);
          }
          // Reply with our own presence so newcomer sees us immediately!
          if (this.relayLastStateObj) {
            this.publishRelay(`${prefix}/ev`, {
              t: 'hello',
              to: s.id,
              p: this.relayLastStateObj,
            } satisfies RelayEventPayload);
          }
        } else if (ev.t === 'hello' && ev.to === this.selfId && ev.p) {
          const s = this.sanitizeIncomingState(ev.p);
          if (!s || s.id === this.selfId) return;
          const isNew = !this.remotePeerIds.has(s.id);
          this.remotePeerIds.add(s.id);
          this.relaySeenAt.set(s.id, Date.now());
          this.relayNames.set(s.id, s.name);
          if (isNew) {
            this.callbacks.onPlayerJoined(s);
            this.emitStatus();
          } else {
            this.callbacks.onPlayerState(s);
          }
        } else if (ev.t === 'leave' && ev.id && ev.id !== this.selfId) {
          if (this.remotePeerIds.delete(ev.id)) {
            const name = this.relayNames.get(ev.id) || sanitizePlayerName(ev.name || 'Friend');
            this.relaySeenAt.delete(ev.id);
            this.relayNames.delete(ev.id);
            this.callbacks.onPlayerLeft(ev.id, name);
            this.emitStatus();
          }
        } else if (ev.t === 'horn' && ev.id && ev.id !== this.selfId) {
          this.callbacks.onRemoteHorn(ev.id, clampCoord(ev.x, -COORD_LIMIT, COORD_LIMIT), clampCoord(ev.z, -COORD_LIMIT, COORD_LIMIT));
        } else if (ev.t === 'ping' && ev.id && ev.id !== this.selfId) {
          this.publishRelay(`${prefix}/ev`, {
            t: 'pong',
            to: ev.id,
            ts: ev.ts,
          } satisfies RelayEventPayload);
        } else if (ev.t === 'pong' && ev.to === this.selfId && typeof ev.ts === 'number') {
          this.latencyMs = Math.max(1, Date.now() - ev.ts);
          this.emitStatus();
        }
      } else if (topic === `${prefix}/ch`) {
        const msg = parsed as Partial<ChatMessage>;
        if (!msg.id || typeof msg.id !== 'string' || this.seenChatIds.has(msg.id)) return;
        const text = sanitizeChatText(msg.text ?? '');
        if (!text) return;
        this.seenChatIds.add(msg.id);
        if (this.seenChatIds.size > 120) {
          const first = this.seenChatIds.values().next().value;
          if (first) this.seenChatIds.delete(first);
        }
        this.callbacks.onChatMessage({
          id: msg.id,
          playerId: typeof msg.playerId === 'string' ? msg.playerId.slice(0, 32) : 'peer',
          playerName: sanitizePlayerName(msg.playerName ?? 'Friend'),
          text,
          timestamp: typeof msg.timestamp === 'number' ? msg.timestamp : Date.now(),
        });
      }
    });

    client.on('offline', () => {
      if (this.mqttClient !== client) return;
      this.connected = false;
      this.transport = 'offline';
      this.emitStatus();
    });

    client.on('error', () => {
      if (this.disposed || this.mqttClient !== client) return;
      if (!openedOnce) {
        window.clearTimeout(failoverTimer);
        this.relayBrokerIndex = (this.relayBrokerIndex + 1) % RELAY_BROKERS.length;
        if (this.joinPayload) {
          void this.connectRelay(this.joinPayload);
        }
      }
    });
  }

  private publishRelay(topic: string, data: unknown): void {
    if (!this.mqttClient || !this.mqttClient.connected) return;
    try {
      this.mqttClient.publish(topic, JSON.stringify(data), { qos: 0, retain: false });
    } catch {
      // Ignore transient publish failure
    }
  }

  private sanitizeIncomingState(raw: Partial<RemotePlayerState>): RemotePlayerState | null {
    if (!raw.id || typeof raw.id !== 'string') return null;
    return {
      id: raw.id.slice(0, 32),
      name: sanitizePlayerName(raw.name ?? 'Friend'),
      room: this.room,
      x: clampCoord(raw.x, -COORD_LIMIT, COORD_LIMIT, 0),
      y: clampCoord(raw.y, -2, 45, 0),
      z: clampCoord(raw.z, -COORD_LIMIT, COORD_LIMIT, 14),
      heading: clampCoord(raw.heading, -100, 100, 0),
      speed: clampCoord(raw.speed, -60, 60, 0),
      steerAngle: clampCoord(raw.steerAngle, -1.2, 1.2, 0),
      inVehicle: Boolean(raw.inVehicle),
      vehicleKind: sanitizeVehicleKind(raw.vehicleKind),
      vehicleColor: typeof raw.vehicleColor === 'string' ? raw.vehicleColor.slice(0, 16) : '#18181b',
      kurtaColor: typeof raw.kurtaColor === 'string' ? raw.kurtaColor.slice(0, 16) : '#f8fafc',
      hasPagdi: Boolean(raw.hasPagdi),
      isBraking: Boolean(raw.isBraking),
      honking: Boolean(raw.honking),
      districtId: typeof raw.districtId === 'string' ? raw.districtId.slice(0, 24) : 'hauz_khas',
      updatedAt: Date.now(),
    };
  }

  private makeStateFromJoin(id: string, joinInfo: JoinPayload): RemotePlayerState {
    return {
      id,
      name: sanitizePlayerName(joinInfo.name),
      room: this.room,
      x: clampCoord(joinInfo.x, -COORD_LIMIT, COORD_LIMIT, 0),
      y: clampCoord(joinInfo.y, -2, 45, 0),
      z: clampCoord(joinInfo.z, -COORD_LIMIT, COORD_LIMIT, 14),
      heading: clampCoord(joinInfo.heading, -100, 100, 0),
      speed: 0,
      steerAngle: 0,
      inVehicle: false,
      vehicleKind: sanitizeVehicleKind(joinInfo.vehicleKind),
      vehicleColor: typeof joinInfo.vehicleColor === 'string' ? joinInfo.vehicleColor.slice(0, 16) : '#18181b',
      kurtaColor: typeof joinInfo.kurtaColor === 'string' ? joinInfo.kurtaColor.slice(0, 16) : '#f8fafc',
      hasPagdi: Boolean(joinInfo.hasPagdi),
      isBraking: false,
      honking: false,
      districtId: 'hauz_khas',
      updatedAt: Date.now(),
    };
  }

  private handleServerMessage(msg: ServerToClientMessage): void {
    if (msg.type === 'welcome') {
      this.selfId = msg.selfId;
      this.room = msg.room;
      this.remotePeerIds = new Set(msg.players.filter((p) => p.id !== msg.selfId).map((p) => p.id));
      this.callbacks.onPlayersSync(msg.players.filter((p) => p.id !== msg.selfId));
      this.callbacks.onChatHistory(msg.chatHistory);
      this.emitStatus();
    } else if (msg.type === 'player_joined') {
      if (msg.player.id === this.selfId) return;
      this.remotePeerIds.add(msg.player.id);
      this.callbacks.onPlayerJoined(msg.player);
      this.emitStatus();
    } else if (msg.type === 'player_left') {
      this.remotePeerIds.delete(msg.playerId);
      this.callbacks.onPlayerLeft(msg.playerId, msg.name);
      this.emitStatus();
    } else if (msg.type === 'player_state') {
      if (msg.player.id === this.selfId) return;
      if (!this.remotePeerIds.has(msg.player.id)) {
        this.remotePeerIds.add(msg.player.id);
        this.emitStatus();
      }
      this.callbacks.onPlayerState(msg.player);
    } else if (msg.type === 'chat') {
      this.callbacks.onChatMessage(msg.message);
    } else if (msg.type === 'horn') {
      if (msg.playerId !== this.selfId) {
        this.callbacks.onRemoteHorn(msg.playerId, msg.x, msg.z);
      }
    } else if (msg.type === 'pong') {
      this.latencyMs = Math.max(1, Date.now() - msg.t);
      this.emitStatus();
    }
  }

  public sendState(state: {
    x: number;
    y: number;
    z: number;
    heading: number;
    speed: number;
    steerAngle: number;
    inVehicle: boolean;
    vehicleKind: VehicleKind;
    vehicleColor: string;
    kurtaColor: string;
    hasPagdi: boolean;
    isBraking: boolean;
    honking: boolean;
    districtId: string;
  }): void {
    if (!this.connected) return;
    if (this.transport === 'ws') {
      this.sendWs({ type: 'state', ...state });
    } else if (this.transport === 'relay') {
      const now = Date.now();
      // Keep ~10Hz smooth sync on public WSS relay + immediate heartbeat while idle
      if (now - this.relayLastStateSent < 100) return;
      this.relayLastStateSent = now;
      const packet: RemotePlayerState = {
        id: this.selfId,
        name: sanitizePlayerName(this.joinPayload?.name ?? 'Jat_HR26'),
        room: this.room,
        x: clampCoord(state.x, -COORD_LIMIT, COORD_LIMIT, 0),
        y: clampCoord(state.y, -2, 45, 0),
        z: clampCoord(state.z, -COORD_LIMIT, COORD_LIMIT, 14),
        heading: clampCoord(state.heading, -100, 100, 0),
        speed: clampCoord(state.speed, -60, 60, 0),
        steerAngle: clampCoord(state.steerAngle, -1.2, 1.2, 0),
        inVehicle: Boolean(state.inVehicle),
        vehicleKind: sanitizeVehicleKind(state.vehicleKind),
        vehicleColor: state.vehicleColor,
        kurtaColor: state.kurtaColor,
        hasPagdi: state.hasPagdi,
        isBraking: state.isBraking,
        honking: state.honking,
        districtId: state.districtId,
        updatedAt: now,
      };
      this.relayLastStateObj = packet;
      this.publishRelay(`${this.relayPrefix}/st`, packet);
    }
  }

  public sendChat(text: string): void {
    if (!this.connected) return;
    if (this.transport === 'ws') {
      this.sendWs({ type: 'chat', text });
    } else if (this.transport === 'relay') {
      const cleaned = sanitizeChatText(text);
      if (!cleaned) return;
      const msg: ChatMessage = {
        id: `${this.selfId}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        playerId: this.selfId,
        playerName: sanitizePlayerName(this.joinPayload?.name ?? 'Jat_HR26'),
        text: cleaned,
        timestamp: Date.now(),
      };
      this.seenChatIds.add(msg.id);
      this.callbacks.onChatMessage(msg);
      this.publishRelay(`${this.relayPrefix}/ch`, msg);
    }
  }

  public sendHorn(): void {
    if (!this.connected) return;
    if (this.transport === 'ws') {
      this.sendWs({ type: 'horn' });
    } else if (this.transport === 'relay' && this.relayLastStateObj) {
      this.publishRelay(`${this.relayPrefix}/ev`, {
        t: 'horn',
        id: this.selfId,
        x: this.relayLastStateObj.x,
        z: this.relayLastStateObj.z,
      } satisfies RelayEventPayload);
    }
  }

  private sendWs(msg: ClientToServerMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private startPingLoop(): void {
    this.stopPingLoop();
    this.pingInterval = window.setInterval(() => {
      if (this.transport === 'ws') {
        this.sendWs({ type: 'ping', t: Date.now() });
      } else if (this.transport === 'relay' && this.remotePeerIds.size > 0) {
        this.publishRelay(`${this.relayPrefix}/ev`, {
          t: 'ping',
          id: this.selfId,
          ts: Date.now(),
        } satisfies RelayEventPayload);
      }
    }, 5000);
  }

  private startStaleSweep(): void {
    this.stopStaleSweep();
    this.staleInterval = window.setInterval(() => {
      const now = Date.now();
      let changed = false;
      for (const [id, last] of this.relaySeenAt.entries()) {
        if (now - last > PEER_STALE_MS) {
          const name = this.relayNames.get(id) || 'Friend';
          this.relaySeenAt.delete(id);
          this.relayNames.delete(id);
          this.remotePeerIds.delete(id);
          this.callbacks.onPlayerLeft(id, name);
          changed = true;
        }
      }
      if (changed) this.emitStatus();
    }, 3000);
  }

  private stopStaleSweep(): void {
    if (this.staleInterval) {
      window.clearInterval(this.staleInterval);
      this.staleInterval = null;
    }
  }

  private stopPingLoop(): void {
    if (this.pingInterval) {
      window.clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
  }

  private emitStatus(): void {
    const count = this.connected ? this.remotePeerIds.size + 1 : 1;
    this.callbacks.onStatusChange(this.connected, this.room, count, this.latencyMs, this.transport);
  }

  private teardownRelay(): void {
    this.stopStaleSweep();
    if (this.mqttClient) {
      try {
        if (this.mqttClient.connected) {
          this.publishRelay(`${this.relayPrefix}/ev`, {
            t: 'leave',
            id: this.selfId,
            name: sanitizePlayerName(this.joinPayload?.name ?? 'Friend'),
          } satisfies RelayEventPayload);
        }
        this.mqttClient.end(true);
      } catch {
        // Ignore end error
      }
      this.mqttClient = null;
    }
  }

  private teardownConnections(): void {
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.stopPingLoop();
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    this.teardownRelay();
    this.connected = false;
    this.transport = 'offline';
    this.latencyMs = null;
  }

  public dispose(): void {
    this.disposed = true;
    this.teardownConnections();
  }
}
