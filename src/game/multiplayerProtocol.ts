import { VehicleKind } from './types';

export interface RemotePlayerState {
  id: string;
  name: string;
  room: string;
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
  updatedAt: number;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  playerName: string;
  text: string;
  timestamp: number;
  system?: boolean;
}

export interface RoomSummary {
  room: string;
  playerCount: number;
}

export type ClientToServerMessage =
  | {
      type: 'join';
      room: string;
      name: string;
      vehicleKind: VehicleKind;
      vehicleColor: string;
      kurtaColor: string;
      hasPagdi: boolean;
      x: number;
      y: number;
      z: number;
      heading: number;
    }
  | {
      type: 'state';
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
    }
  | {
      type: 'chat';
      text: string;
    }
  | {
      type: 'horn';
    }
  | {
      type: 'ping';
      t: number;
    };

export type ServerToClientMessage =
  | {
      type: 'welcome';
      selfId: string;
      room: string;
      players: RemotePlayerState[];
      chatHistory: ChatMessage[];
    }
  | {
      type: 'player_joined';
      player: RemotePlayerState;
    }
  | {
      type: 'player_left';
      playerId: string;
      name: string;
    }
  | {
      type: 'player_state';
      player: RemotePlayerState;
    }
  | {
      type: 'chat';
      message: ChatMessage;
    }
  | {
      type: 'horn';
      playerId: string;
      x: number;
      z: number;
    }
  | {
      type: 'pong';
      t: number;
    };

export type MultiplayerTransport = 'ws' | 'relay' | 'offline';

export const COORD_LIMIT = 820;

export function isKnownStaticHost(hostname: string): boolean {
  return /\.(netlify\.app|netlify\.live|vercel\.app|pages\.dev|github\.io|surge\.sh|web\.app|firebaseapp\.com)$/i.test(
    hostname || '',
  );
}

export function getRelayTopicPrefix(roomCode: string): string {
  return `southdelhi-ncr-mp-v2/${sanitizeRoomCode(roomCode)}`;
}

export function sanitizeRoomCode(raw: string): string {
  const cleaned = String(raw || 'SOUTH-DELHI-1')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 20);
  return cleaned || 'SOUTH-DELHI-1';
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `DL-${suffix}`;
}

export function parseRoomFromSearch(search: string): string | null {
  try {
    const params = new URLSearchParams(search);
    const raw = params.get('room');
    if (!raw || !raw.trim()) return null;
    return sanitizeRoomCode(raw);
  } catch {
    return null;
  }
}

export function buildRoomInviteUrl(roomCode: string, currentHref: string): string {
  const safeRoom = sanitizeRoomCode(roomCode);
  try {
    const url = new URL(currentHref);
    url.searchParams.set('room', safeRoom);
    url.searchParams.delete('autostart');
    return url.toString();
  } catch {
    return `?room=${encodeURIComponent(safeRoom)}`;
  }
}

export function sanitizePlayerName(raw: string): string {
  const cleaned = String(raw || 'Jat_HR26')
    .replace(/[\r\n\t<>]/g, '')
    .trim()
    .slice(0, 18);
  return cleaned || 'Jat_HR26';
}

export function sanitizeChatText(raw: string): string {
  return String(raw || '')
    .replace(/[\r\n\t<>]/g, ' ')
    .trim()
    .slice(0, 140);
}

export function clampCoord(n: unknown, min: number, max: number, fallback = 0): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export const VALID_VEHICLE_KINDS: ReadonlySet<string> = new Set([
  'suv_thar',
  'suv_scorpio',
  'suv_fortuner',
  'suv_endeavour',
  'suv_bolero',
  'suv_gwagon',
  'vip_gypsy',
  'sedan',
  'hatchback',
  'sports',
  'omni_van',
  'delivery_truck',
  'motorcycle',
  'splendor',
  'ktm_duke',
  'scooter',
  'auto_rickshaw',
  'e_rickshaw',
  'city_bus',
  'police',
  'tractor',
]);

export function sanitizeVehicleKind(kind: unknown): VehicleKind {
  if (typeof kind === 'string' && VALID_VEHICLE_KINDS.has(kind)) {
    return kind as VehicleKind;
  }
  return 'suv_thar';
}
