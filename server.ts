import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  COORD_LIMIT,
  ChatMessage,
  ClientToServerMessage,
  RemotePlayerState,
  RoomSummary,
  ServerToClientMessage,
  clampCoord,
  sanitizeChatText,
  sanitizePlayerName,
  sanitizeRoomCode,
  sanitizeVehicleKind,
} from './src/game/multiplayerProtocol.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface RoomBucket {
  players: Map<string, RemotePlayerState>;
  sockets: Map<string, WebSocket>;
  chatHistory: ChatMessage[];
}

const rooms = new Map<string, RoomBucket>();
let nextPlayerSeq = 1;
let nextMsgSeq = 1;

function getOrCreateRoom(roomCode: string): RoomBucket {
  let bucket = rooms.get(roomCode);
  if (!bucket) {
    bucket = {
      players: new Map(),
      sockets: new Map(),
      chatHistory: [],
    };
    rooms.set(roomCode, bucket);
  }
  return bucket;
}

function broadcastToRoom(
  room: RoomBucket,
  payload: ServerToClientMessage,
  excludePlayerId?: string,
): void {
  const raw = JSON.stringify(payload);
  for (const [pid, ws] of room.sockets.entries()) {
    if (excludePlayerId && pid === excludePlayerId) continue;
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(raw);
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    let totalPlayers = 0;
    for (const r of rooms.values()) {
      totalPlayers += r.players.size;
    }
    res.json({ ok: true, rooms: rooms.size, playersOnline: totalPlayers });
  });

  app.get('/api/rooms', (_req, res) => {
    const list: RoomSummary[] = [];
    for (const [room, bucket] of rooms.entries()) {
      if (bucket.players.size > 0) {
        list.push({ room, playerCount: bucket.players.size });
      }
    }
    if (!list.some((r) => r.room === 'SOUTH-DELHI-1')) {
      list.unshift({ room: 'SOUTH-DELHI-1', playerCount: 0 });
    }
    res.json({ rooms: list });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const playerId = `p_${nextPlayerSeq++}_${Math.random().toString(36).slice(2, 6)}`;
    let joinedRoomCode: string | null = null;

    const leaveCurrentRoom = () => {
      if (!joinedRoomCode) return;
      const room = rooms.get(joinedRoomCode);
      if (!room) return;
      const existing = room.players.get(playerId);
      room.players.delete(playerId);
      room.sockets.delete(playerId);
      if (existing) {
        broadcastToRoom(room, {
          type: 'player_left',
          playerId,
          name: existing.name,
        });
      }
      if (room.players.size === 0) {
        rooms.delete(joinedRoomCode);
      }
      joinedRoomCode = null;
    };

    ws.on('message', (data) => {
      let msg: ClientToServerMessage;
      try {
        msg = JSON.parse(String(data)) as ClientToServerMessage;
      } catch {
        return;
      }

      if (msg.type === 'ping') {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'pong', t: msg.t } satisfies ServerToClientMessage));
        }
        return;
      }

      if (msg.type === 'join') {
        leaveCurrentRoom();
        const roomCode = sanitizeRoomCode(msg.room);
        const room = getOrCreateRoom(roomCode);
        joinedRoomCode = roomCode;

        const player: RemotePlayerState = {
          id: playerId,
          name: sanitizePlayerName(msg.name),
          room: roomCode,
          x: clampCoord(msg.x, -COORD_LIMIT, COORD_LIMIT, 0),
          y: clampCoord(msg.y, -2, 45, 0),
          z: clampCoord(msg.z, -COORD_LIMIT, COORD_LIMIT, 14),
          heading: clampCoord(msg.heading, -100, 100, 0),
          speed: 0,
          steerAngle: 0,
          inVehicle: false,
          vehicleKind: sanitizeVehicleKind(msg.vehicleKind),
          vehicleColor: typeof msg.vehicleColor === 'string' ? msg.vehicleColor.slice(0, 16) : '#1c1917',
          kurtaColor: typeof msg.kurtaColor === 'string' ? msg.kurtaColor.slice(0, 16) : '#f8fafc',
          hasPagdi: Boolean(msg.hasPagdi),
          isBraking: false,
          honking: false,
          districtId: 'hauz_khas',
          updatedAt: Date.now(),
        };

        const existingPlayers = Array.from(room.players.values());
        room.players.set(playerId, player);
        room.sockets.set(playerId, ws);

        const welcome: ServerToClientMessage = {
          type: 'welcome',
          selfId: playerId,
          room: roomCode,
          players: existingPlayers,
          chatHistory: room.chatHistory.slice(-18),
        };
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify(welcome));
        }

        broadcastToRoom(
          room,
          {
            type: 'player_joined',
            player,
          },
          playerId,
        );
        return;
      }

      if (!joinedRoomCode) return;
      const room = rooms.get(joinedRoomCode);
      if (!room) return;
      const player = room.players.get(playerId);
      if (!player) return;

      if (msg.type === 'state') {
        player.x = clampCoord(msg.x, -COORD_LIMIT, COORD_LIMIT, player.x);
        player.y = clampCoord(msg.y, -2, 45, player.y);
        player.z = clampCoord(msg.z, -COORD_LIMIT, COORD_LIMIT, player.z);
        player.heading = clampCoord(msg.heading, -100, 100, player.heading);
        player.speed = clampCoord(msg.speed, -60, 60, 0);
        player.steerAngle = clampCoord(msg.steerAngle, -1.2, 1.2, 0);
        player.inVehicle = Boolean(msg.inVehicle);
        player.vehicleKind = sanitizeVehicleKind(msg.vehicleKind);
        player.vehicleColor =
          typeof msg.vehicleColor === 'string' ? msg.vehicleColor.slice(0, 16) : player.vehicleColor;
        player.kurtaColor =
          typeof msg.kurtaColor === 'string' ? msg.kurtaColor.slice(0, 16) : player.kurtaColor;
        player.hasPagdi = Boolean(msg.hasPagdi);
        player.isBraking = Boolean(msg.isBraking);
        player.honking = Boolean(msg.honking);
        player.districtId =
          typeof msg.districtId === 'string' ? msg.districtId.slice(0, 24) : player.districtId;
        player.updatedAt = Date.now();

        broadcastToRoom(
          room,
          {
            type: 'player_state',
            player,
          },
          playerId,
        );
      } else if (msg.type === 'chat') {
        const text = sanitizeChatText(msg.text);
        if (!text) return;
        const chatMsg: ChatMessage = {
          id: `c_${nextMsgSeq++}`,
          playerId,
          playerName: player.name,
          text,
          timestamp: Date.now(),
        };
        room.chatHistory.push(chatMsg);
        if (room.chatHistory.length > 30) room.chatHistory.shift();
        broadcastToRoom(room, { type: 'chat', message: chatMsg });
      } else if (msg.type === 'horn') {
        broadcastToRoom(
          room,
          {
            type: 'horn',
            playerId,
            x: player.x,
            z: player.z,
          },
          playerId,
        );
      }
    });

    ws.on('close', () => {
      leaveCurrentRoom();
    });
    ws.on('error', () => {
      leaveCurrentRoom();
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`South Delhi: The Capital server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
