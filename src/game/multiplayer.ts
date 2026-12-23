import {
  ChatMessage,
  ClientToServerMessage,
  RemotePlayerState,
  ServerToClientMessage,
} from './multiplayerProtocol';
import { VehicleKind } from './types';

export interface MultiplayerCallbacks {
  onStatusChange: (connected: boolean, room: string, playerCount: number, latencyMs: number | null) => void;
  onPlayersSync: (players: RemotePlayerState[]) => void;
  onPlayerJoined: (player: RemotePlayerState) => void;
  onPlayerLeft: (playerId: string, name: string) => void;
  onPlayerState: (player: RemotePlayerState) => void;
  onChatHistory: (messages: ChatMessage[]) => void;
  onChatMessage: (message: ChatMessage) => void;
  onRemoteHorn: (playerId: string, x: number, z: number) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private callbacks: MultiplayerCallbacks;
  private disposed = false;
  private reconnectTimer: number | null = null;
  private pingInterval: number | null = null;
  private selfId: string | null = null;
  private connected = false;
  private room = 'SOUTH-DELHI-1';
  private playerCount = 1;
  private latencyMs: number | null = null;
  private joinPayload: Omit<Extract<ClientToServerMessage, { type: 'join' }>, 'type'> | null = null;
  private hasEverConnected = false;
  private failedAttempts = 0;

  constructor(callbacks: MultiplayerCallbacks) {
    this.callbacks = callbacks;
  }

  public connect(joinInfo: Omit<Extract<ClientToServerMessage, { type: 'join' }>, 'type'>): void {
    this.joinPayload = joinInfo;
    this.room = joinInfo.room;
    if (this.disposed) return;

    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      if (this.ws.readyState === WebSocket.OPEN) {
        this.send({ type: 'join', ...joinInfo });
      }
      return;
    }

    const customWsUrl = (import.meta as { env?: { VITE_WS_URL?: string } }).env?.VITE_WS_URL?.trim();
    const isNetlifyHost =
      typeof window !== 'undefined' &&
      !customWsUrl &&
      /\.netlify\.(app|live)$/i.test(window.location.hostname);
    if (isNetlifyHost) {
      // Static Netlify host has no bundled /ws server; stay cleanly in solo mode without console errors.
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = customWsUrl || `${proto}//${window.location.host}/ws`;

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        if (this.disposed) {
          ws.close();
          return;
        }
        this.connected = true;
        this.hasEverConnected = true;
        this.failedAttempts = 0;
        if (this.joinPayload) {
          this.send({ type: 'join', ...this.joinPayload });
        }
        if (this.pingInterval) window.clearInterval(this.pingInterval);
        this.pingInterval = window.setInterval(() => {
          this.send({ type: 'ping', t: Date.now() });
        }, 5000);
        this.emitStatus();
      };

      ws.onmessage = (event) => {
        let msg: ServerToClientMessage;
        try {
          msg = JSON.parse(String(event.data)) as ServerToClientMessage;
        } catch {
          return;
        }

        if (msg.type === 'welcome') {
          this.selfId = msg.selfId;
          this.room = msg.room;
          this.playerCount = msg.players.length + 1;
          this.callbacks.onPlayersSync(msg.players);
          this.callbacks.onChatHistory(msg.chatHistory);
          this.emitStatus();
        } else if (msg.type === 'player_joined') {
          if (msg.player.id === this.selfId) return;
          this.playerCount++;
          this.callbacks.onPlayerJoined(msg.player);
          this.emitStatus();
        } else if (msg.type === 'player_left') {
          this.playerCount = Math.max(1, this.playerCount - 1);
          this.callbacks.onPlayerLeft(msg.playerId, msg.name);
          this.emitStatus();
        } else if (msg.type === 'player_state') {
          if (msg.player.id === this.selfId) return;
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
      };

      ws.onclose = () => {
        const wasConnected = this.connected;
        this.connected = false;
        this.ws = null;
        if (!wasConnected && !this.hasEverConnected) {
          this.failedAttempts += 1;
        }
        if (this.pingInterval) {
          window.clearInterval(this.pingInterval);
          this.pingInterval = null;
        }
        this.emitStatus();
        // Stop retrying if the server never existed (e.g. static hosting)
        if (!this.hasEverConnected && this.failedAttempts >= 2) {
          return;
        }
        if (!this.disposed && !this.reconnectTimer) {
          this.reconnectTimer = window.setTimeout(() => {
            this.reconnectTimer = null;
            if (this.joinPayload) this.connect(this.joinPayload);
          }, 2500);
        }
      };

      ws.onerror = () => {
        // Handled cleanly by onclose reconnect
      };
    } catch {
      // Ignore browser WebSocket construction failures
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
    this.send({ type: 'state', ...state });
  }

  public sendChat(text: string): void {
    if (!this.connected) return;
    this.send({ type: 'chat', text });
  }

  public sendHorn(): void {
    if (!this.connected) return;
    this.send({ type: 'horn' });
  }

  private send(msg: ClientToServerMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private emitStatus(): void {
    this.callbacks.onStatusChange(this.connected, this.room, this.playerCount, this.latencyMs);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.reconnectTimer) window.clearTimeout(this.reconnectTimer);
    if (this.pingInterval) window.clearInterval(this.pingInterval);
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
  }
}
