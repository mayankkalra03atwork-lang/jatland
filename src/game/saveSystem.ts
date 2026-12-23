import { createInitialFarmPlots } from './farming';
import { GameSettings, SaveData } from './types';

const SAVE_KEY = 'south_delhi_capital_save_v1';
const SETTINGS_KEY = 'south_delhi_capital_settings_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  language: 'hr',
  graphics: 'medium',
  masterVolume: 0.75,
  sfxVolume: 0.85,
  ambienceVolume: 0.65,
  mouseSensitivity: 1.0,
  autoDayNight: true,
  playerName: 'Choudhary_HR26',
  roomCode: 'SOUTH-DELHI-1',
  kurtaColor: '#2b3545',
  tharColor: '#18181b',
  hasPagdi: false,
};

export const INITIAL_SAVE_DATA: SaveData = {
  version: 1,
  playerX: 0,
  playerZ: 14,
  playerHeading: 0,
  money: 2500,
  completedMissionIds: [],
  currentMissionId: 1,
  timeOfDay: 16.35, // Warm golden-hour Indian afternoon sunlight with long dappled shadows
  weather: 'clear',
  unlockedVehicles: ['suv_thar'],
  unlockedWeapons: ['fists'],
  streetCred: 0,
  ownedTerritoryIds: [],
  nitroLevel: 1,
  armorLevel: 1,
  farmPlots: createInitialFarmPlots(),
  savedAt: Date.now(),
};

export function loadSettings(): GameSettings {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return { ...DEFAULT_SETTINGS };
    }
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function normalizeSaveData(raw: Partial<SaveData> | null | undefined): SaveData | null {
  if (!raw || raw.version !== 1) return null;
  if (typeof raw.playerX !== 'number' || typeof raw.playerZ !== 'number') return null;

  const isFiniteCoord = (n: number, min: number, max: number) =>
    Number.isFinite(n) && n >= min && n <= max;
  // Reject void interior coordinates (interiors live at x >= 1800) back to safe spawn
  const validCoords =
    isFiniteCoord(raw.playerX, -900, 900) && isFiniteCoord(raw.playerZ, -900, 900);

  const uniqueStrings = (arr: unknown): string[] =>
    Array.isArray(arr)
      ? Array.from(new Set(arr.filter((item): item is string => typeof item === 'string')))
      : [];

  const unlockedWeaponsRaw = uniqueStrings(raw.unlockedWeapons) as NonNullable<SaveData['unlockedWeapons']>;
  const unlockedWeapons: NonNullable<SaveData['unlockedWeapons']> = unlockedWeaponsRaw.length > 0
    ? unlockedWeaponsRaw
    : ['fists'];
  if (!unlockedWeapons.includes('fists')) unlockedWeapons.unshift('fists');

  const unlockedVehiclesRaw = uniqueStrings(raw.unlockedVehicles);
  const unlockedVehicles = unlockedVehiclesRaw.length > 0
    ? (unlockedVehiclesRaw as SaveData['unlockedVehicles'])
    : ['suv_thar' as const];

  const completedMissionIds = Array.isArray(raw.completedMissionIds)
    ? Array.from(
        new Set(raw.completedMissionIds.filter((id): id is number => typeof id === 'number' && Number.isInteger(id) && id >= 1)),
      )
    : [];

  return {
    ...INITIAL_SAVE_DATA,
    ...raw,
    playerX: validCoords ? raw.playerX : INITIAL_SAVE_DATA.playerX,
    playerZ: validCoords ? raw.playerZ : INITIAL_SAVE_DATA.playerZ,
    playerHeading: Number.isFinite(raw.playerHeading) ? (raw.playerHeading as number) : 0,
    money: Number.isFinite(raw.money) ? Math.max(0, Math.round(raw.money as number)) : INITIAL_SAVE_DATA.money,
    timeOfDay: Number.isFinite(raw.timeOfDay)
      ? (((raw.timeOfDay as number) % 24) + 24) % 24
      : INITIAL_SAVE_DATA.timeOfDay,
    weather: raw.weather === 'rain' ? 'rain' : 'clear',
    completedMissionIds,
    unlockedVehicles,
    unlockedWeapons,
    streetCred: Number.isFinite(raw.streetCred) ? Math.max(0, Math.round(raw.streetCred as number)) : 0,
    ownedTerritoryIds: uniqueStrings(raw.ownedTerritoryIds),
    nitroLevel: Number.isFinite(raw.nitroLevel) ? Math.max(1, Math.min(5, Math.round(raw.nitroLevel as number))) : 1,
    armorLevel: Number.isFinite(raw.armorLevel) ? Math.max(1, Math.min(5, Math.round(raw.armorLevel as number))) : 1,
    farmPlots: Array.isArray(raw.farmPlots) && raw.farmPlots.length === 12
      ? raw.farmPlots
      : createInitialFarmPlots(),
    savedAt: Number.isFinite(raw.savedAt) ? (raw.savedAt as number) : Date.now(),
  };
}

export function loadSaveGame(): SaveData | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return normalizeSaveData(JSON.parse(raw) as Partial<SaveData>);
  } catch {
    return null;
  }
}

export function writeSaveGame(data: SaveData): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({ ...data, savedAt: Date.now() }));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSaveGame(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
}
