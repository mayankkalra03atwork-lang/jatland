import { DistrictId, Vec2 } from './types';

export type WeaponId = 'fists' | 'lathi' | 'pistol' | 'rifle';

export interface WeaponDef {
  id: WeaponId;
  slot: 1 | 2 | 3 | 4;
  nameEn: string;
  nameHi: string;
  cost: number;
  damage: number;
  range: number;
  cooldownSec: number;
  isMelee: boolean;
  magSize: number;
  reloadSec: number;
  tracerColor: number;
  heatPerShot: number;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  fists: {
    id: 'fists',
    slot: 1,
    nameEn: 'Desi Knuckles',
    nameHi: 'देसी मुक्का',
    cost: 0,
    damage: 34,
    range: 3.1,
    cooldownSec: 0.34,
    isMelee: true,
    magSize: 0,
    reloadSec: 0,
    tracerColor: 0xfbbf24,
    heatPerShot: 0.25,
  },
  lathi: {
    id: 'lathi',
    slot: 2,
    nameEn: 'Haryanvi Lathi',
    nameHi: 'हरियाणवी लाठी',
    cost: 450,
    damage: 58,
    range: 4.1,
    cooldownSec: 0.46,
    isMelee: true,
    magSize: 0,
    reloadSec: 0,
    tracerColor: 0xf59e0b,
    heatPerShot: 0.35,
  },
  pistol: {
    id: 'pistol',
    slot: 3,
    nameEn: '9mm Blackout',
    nameHi: '9mm पिस्टल',
    cost: 1400,
    damage: 40,
    range: 48,
    cooldownSec: 0.23,
    isMelee: false,
    magSize: 12,
    reloadSec: 1.0,
    tracerColor: 0xfde047,
    heatPerShot: 0.5,
  },
  rifle: {
    id: 'rifle',
    slot: 4,
    nameEn: 'AK-47 Tactical',
    nameHi: 'AK-47 टैक्टिकल',
    cost: 3800,
    damage: 32,
    range: 64,
    cooldownSec: 0.11,
    isMelee: false,
    magSize: 30,
    reloadSec: 1.45,
    tracerColor: 0xf97316,
    heatPerShot: 0.65,
  },
};

export const WEAPON_ORDER: WeaponId[] = ['fists', 'lathi', 'pistol', 'rifle'];

export interface TerritoryDef {
  id: string;
  district: DistrictId;
  nameEn: string;
  nameHi: string;
  x: number;
  z: number;
  radius: number;
  rivalCount: number;
  rivalHp: number;
  payoutPerCycle: number;
  credReward: number;
  captureCash: number;
}

export const TERRITORIES: TerritoryDef[] = [
  {
    id: 'hk_club',
    district: 'hauz_khas',
    nameEn: 'HKV Syndicate Club',
    nameHi: 'हौज़ खास क्लब अड्डा',
    x: 0,
    z: -24,
    radius: 22,
    rivalCount: 3,
    rivalHp: 90,
    payoutPerCycle: 350,
    credReward: 120,
    captureCash: 900,
  },
  {
    id: 'gk_market',
    district: 'greater_kailash',
    nameEn: 'GK-1 M-Block Turf',
    nameHi: 'GK-1 एम-ब्लॉक अड्डा',
    x: 244.5,
    z: -155,
    radius: 24,
    rivalCount: 3,
    rivalHp: 100,
    payoutPerCycle: 420,
    credReward: 140,
    captureCash: 1100,
  },
  {
    id: 'cp_plaza',
    district: 'connaught_place',
    nameEn: 'CP Inner Circle',
    nameHi: 'कनॉट प्लेस सर्कल',
    x: 0,
    z: -340,
    radius: 28,
    rivalCount: 4,
    rivalHp: 110,
    payoutPerCycle: 500,
    credReward: 160,
    captureCash: 1350,
  },
  {
    id: 'old_delhi_market',
    district: 'old_delhi',
    nameEn: 'Chandni Chowk Ring',
    nameHi: 'चांदनी चौक गैंग',
    x: -10,
    z: -485,
    radius: 25,
    rivalCount: 4,
    rivalHp: 115,
    payoutPerCycle: 460,
    credReward: 155,
    captureCash: 1250,
  },
  {
    id: 'cyberhub_plaza',
    district: 'gurgaon',
    nameEn: 'CyberHub Tower Turf',
    nameHi: 'साइबरहब टावर',
    x: -360,
    z: 258,
    radius: 26,
    rivalCount: 4,
    rivalHp: 120,
    payoutPerCycle: 600,
    credReward: 185,
    captureCash: 1600,
  },
  {
    id: 'noida_sector18',
    district: 'noida',
    nameEn: 'Noida Sec-18 Plaza',
    nameHi: 'नोएडा सेक्टर-18',
    x: 470,
    z: -10,
    radius: 26,
    rivalCount: 4,
    rivalHp: 120,
    payoutPerCycle: 560,
    credReward: 175,
    captureCash: 1500,
  },
];

export const CP_VAULT_HEIST = {
  id: 'cp_central_vault',
  nameEn: 'CP Central Bank Vault',
  nameHi: 'CP सेंट्रल बैंक तिजोरी',
  x: -140,
  z: -340,
  radius: 10,
  crackDurationSec: 10,
  payoutCash: 5000,
  credReward: 260,
  escapePoint: { x: -96, z: 58 } as Vec2,
  escapeRadius: 18,
  wantedLevel: 4,
};

export type HeistPhase = 'ready' | 'cracking' | 'escape' | 'cooldown';

export interface HeistState {
  phase: HeistPhase;
  timerSec: number;
}

export function createInitialHeistState(): HeistState {
  return { phase: 'ready', timerSec: 0 };
}

export function stepHeistState(
  state: HeistState,
  dt: number,
  playerPos: Vec2,
): {
  next: HeistState;
  event: 'cracked' | 'escaped' | 'ready' | null;
} {
  if (state.phase === 'ready') {
    return { next: state, event: null };
  }
  if (state.phase === 'cracking') {
    const dist = Math.hypot(playerPos.x - CP_VAULT_HEIST.x, playerPos.z - CP_VAULT_HEIST.z);
    // Pause cracking if player drifts too far outside vault perimeter
    if (dist > CP_VAULT_HEIST.radius + 9) {
      return { next: state, event: null };
    }
    const rem = state.timerSec - dt;
    if (rem <= 0) {
      return { next: { phase: 'escape', timerSec: 0 }, event: 'cracked' };
    }
    return { next: { phase: 'cracking', timerSec: rem }, event: null };
  }
  if (state.phase === 'escape') {
    const distEsc = Math.hypot(
      playerPos.x - CP_VAULT_HEIST.escapePoint.x,
      playerPos.z - CP_VAULT_HEIST.escapePoint.z,
    );
    if (distEsc <= CP_VAULT_HEIST.escapeRadius) {
      return { next: { phase: 'cooldown', timerSec: 40 }, event: 'escaped' };
    }
    return { next: state, event: null };
  }
  const rem = state.timerSec - dt;
  if (rem <= 0) {
    return { next: { phase: 'ready', timerSec: 0 }, event: 'ready' };
  }
  return { next: { phase: 'cooldown', timerSec: rem }, event: null };
}

export function calcEmpireIncome(ownedTerritoryIds: string[]): number {
  const owned = new Set(ownedTerritoryIds);
  let total = 0;
  for (const t of TERRITORIES) {
    if (owned.has(t.id)) total += t.payoutPerCycle;
  }
  return total;
}

export interface RankTier {
  level: number;
  titleEn: string;
  titleHi: string;
  minCred: number;
  nextCred: number | null;
}

const RANK_TIERS: RankTier[] = [
  { level: 1, titleEn: 'Street Rookie', titleHi: 'नया छोरा', minCred: 0, nextCred: 150 },
  { level: 2, titleEn: 'Gully Enforcer', titleHi: 'गली दबंग', minCred: 150, nextCred: 400 },
  { level: 3, titleEn: 'South Delhi Boss', titleHi: 'साउथ दिल्ली बॉस', minCred: 400, nextCred: 800 },
  { level: 4, titleEn: 'NCR Don', titleHi: 'NCR डॉन', minCred: 800, nextCred: 1400 },
  { level: 5, titleEn: 'Capital Kingpin', titleHi: 'दिल्ली का बादशाह', minCred: 1400, nextCred: null },
];

export function getRankForCred(cred: number): RankTier {
  let current = RANK_TIERS[0];
  for (const tier of RANK_TIERS) {
    if (cred >= tier.minCred) current = tier;
  }
  return current;
}

export function getUpgradeCost(currentLevel: number): number {
  return currentLevel * 900;
}

export function getNitroCapacity(nitroLevel: number): number {
  return 100 + Math.max(0, nitroLevel - 1) * 35;
}

export function getNitroSpeedBonus(nitroLevel: number): number {
  return 1.38 + Math.max(0, nitroLevel - 1) * 0.08;
}

export function getArmorDamageFactor(armorLevel: number): number {
  return Math.max(0.45, 1 - Math.max(0, armorLevel - 1) * 0.16);
}

export interface AimTargetCandidate {
  id: string;
  x: number;
  z: number;
  alive: boolean;
}

export function findBestAimTarget(
  originX: number,
  originZ: number,
  aimYaw: number,
  range: number,
  candidates: AimTargetCandidate[],
  coneHalfAngleRad = 0.65,
): AimTargetCandidate | null {
  // Forward vector matches player/camera convention: (-sin(yaw), -cos(yaw))
  const fx = -Math.sin(aimYaw);
  const fz = -Math.cos(aimYaw);
  let best: AimTargetCandidate | null = null;
  let bestScore = Infinity;

  for (const c of candidates) {
    if (!c.alive) continue;
    const dx = c.x - originX;
    const dz = c.z - originZ;
    const dist = Math.hypot(dx, dz);
    if (dist > range || dist < 0.001) continue;
    const dot = (dx * fx + dz * fz) / dist;
    const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
    if (angle > coneHalfAngleRad && dist > 3.2) continue;
    const score = dist + angle * 10;
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}

export type RadioStationId = 'off' | 'drill' | 'phonk' | 'lofi';

export const RADIO_STATIONS: Array<{ id: RadioStationId; label: string }> = [
  { id: 'off', label: 'RADIO OFF' },
  { id: 'drill', label: 'HR-26 DRILL' },
  { id: 'phonk', label: 'DELHI PHONK' },
  { id: 'lofi', label: 'YAMUNA LO-FI' },
];
