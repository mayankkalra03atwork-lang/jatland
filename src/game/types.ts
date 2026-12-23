import type { HeistPhase, RadioStationId, WeaponId } from './actionSystems';

export type DistrictId =
  | 'hauz_khas'
  | 'greater_kailash'
  | 'saket'
  | 'mehrauli'
  | 'vasant_kunj'
  | 'connaught_place'
  | 'old_delhi'
  | 'lutyens'
  | 'gurgaon'
  | 'noida'
  | 'ghaziabad'
  | 'faridabad';

export type GameLanguage = 'hr' | 'hi' | 'en';

export type GameScreenMode = 'title' | 'playing' | 'paused' | 'map' | 'gameover';

export type GraphicsQuality = 'low' | 'medium' | 'high';

export type WeatherType = 'clear' | 'rain';

export type VehicleKind =
  | 'suv_thar'
  | 'suv_scorpio'
  | 'suv_fortuner'
  | 'suv_endeavour'
  | 'suv_bolero'
  | 'suv_gwagon'
  | 'vip_gypsy'
  | 'sedan'
  | 'hatchback'
  | 'sports'
  | 'omni_van'
  | 'delivery_truck'
  | 'motorcycle'
  | 'splendor'
  | 'ktm_duke'
  | 'scooter'
  | 'auto_rickshaw'
  | 'e_rickshaw'
  | 'city_bus'
  | 'police'
  | 'tractor';

export type FarmCropType = 'wheat' | 'corn';

export interface FarmPlotState {
  id: number;
  x: number;
  z: number;
  crop: FarmCropType | null;
  stage: 0 | 1 | 2 | 3 | 4; // 0 = empty ploughed soil, 1..3 = growing, 4 = ripe harvestable
  growthSec: number;
  watered: boolean;
}

export interface Vec2 {
  x: number;
  z: number;
}

export interface DistrictInfo {
  id: DistrictId;
  name: string;
  subtitle: string;
  center: Vec2;
  radius: number;
  accentColor: string;
  description: string;
}

export interface RoadSegment {
  id: string;
  name: string;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  width: number;
  hasDivider?: boolean;
  district: DistrictId;
}

export interface IntersectionNode {
  id: string;
  x: number;
  z: number;
  hasSignal: boolean;
  connectedRoadIds: string[];
}

export interface BuildingFootprint {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  district: DistrictId;
  style:
    | 'cafe'
    | 'heritage'
    | 'kothi'
    | 'mall'
    | 'commercial'
    | 'apartment'
    | 'vendor'
    | 'temple_arch'
    | 'masjid'
    | 'red_fort'
    | 'india_gate'
    | 'colonnade'
    | 'cyber_tower';
  color: string;
  accentColor?: string;
  signText?: string;
  collidable: boolean;
}

export interface AABB {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
}

export interface VehicleSpec {
  kind: VehicleKind;
  displayName: string;
  maxSpeed: number; // m/s
  accel: number; // m/s^2
  reverseSpeed: number;
  brakeDecel: number;
  turnRate: number; // rad/s
  grip: number;
  length: number;
  width: number;
  height: number;
  wheelRadius: number;
  mass: number;
  primaryColor: string;
  secondaryColor: string;
  isTwoWheeler?: boolean;
}

export interface VehicleRuntime {
  id: string;
  spec: VehicleSpec;
  x: number;
  y: number;
  z: number;
  heading: number; // radians, 0 = -Z (north)
  speed: number; // forward velocity m/s
  lateralVel: number;
  steerAngle: number;
  wheelSpin: number;
  pitch: number;
  roll: number;
  health: number;
  isPlayerDriven: boolean;
  isPolice?: boolean;
  isRacer?: boolean;
  sirenOn?: boolean;
  isBraking?: boolean;
  colorOverride?: string;
}

export interface PlayerRuntime {
  x: number;
  y: number;
  z: number;
  vy: number;
  heading: number;
  speed: number;
  walkPhase: number;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  health: number;
  stamina: number;
  inVehicleId: string | null;
}

export interface MissionObjective {
  id: string;
  label: string;
  target: Vec2;
  radius: number;
  requiresVehicle?: boolean;
}

export interface MissionDef {
  id: number;
  title: string;
  district: DistrictId;
  briefing: string;
  rewardMoney: number;
  timeLimitSec: number | null;
  wantedOnStart?: number;
  objectives: MissionObjective[];
  isRace?: boolean;
}

export interface MissionState {
  activeMissionId: number | null;
  objectiveIndex: number;
  completedMissionIds: number[];
  timerRemaining: number | null;
  status: 'idle' | 'active' | 'completed' | 'failed';
  failReason?: string;
}

export interface GameSettings {
  language: GameLanguage;
  graphics: GraphicsQuality;
  masterVolume: number;
  sfxVolume: number;
  ambienceVolume: number;
  mouseSensitivity: number;
  autoDayNight: boolean;
  playerName: string;
  roomCode: string;
  kurtaColor: string;
  tharColor: string;
  hasPagdi: boolean;
}

export interface SaveData {
  version: 1;
  playerX: number;
  playerZ: number;
  playerHeading: number;
  money: number;
  completedMissionIds: number[];
  currentMissionId: number | null;
  timeOfDay: number; // 0..24 hours
  weather: WeatherType;
  unlockedVehicles: VehicleKind[];
  unlockedWeapons?: WeaponId[];
  streetCred?: number;
  ownedTerritoryIds?: string[];
  nitroLevel?: number;
  armorLevel?: number;
  farmPlots?: FarmPlotState[];
  savedAt: number;
}

export interface RemotePeerHudInfo {
  id: string;
  name: string;
  x: number;
  z: number;
  heading: number;
  inVehicle: boolean;
  districtId: string;
}

export interface HudSnapshot {
  screen: GameScreenMode;
  health: number;
  stamina: number;
  money: number;
  wantedLevel: number;
  districtName: string;
  districtId: DistrictId;
  inVehicle: boolean;
  vehicleName: string;
  speedKmh: number;
  timeOfDay: number;
  weather: WeatherType;
  missionId: number | null;
  objectiveId: string | null;
  missionTitle: string;
  objectiveLabel: string;
  missionTimer: number | null;
  missionDistanceM: number | null;
  interactPrompt: string | null;
  isNearChaiStall: boolean;
  isNearHaweli: boolean;
  nearbyFarmAction: 'plant' | 'water' | 'harvest' | null;
  selectedCrop: FarmCropType;
  farmPlotsReady: number;
  farmPlotsPlanted: number;
  nearbyVehicleName: string | null;
  toastMessage: string | null;
  playerPos: Vec2;
  playerHeading: number;
  gpsTarget: Vec2 | null;
  gpsPath: Vec2[];
  completedMissionsCount: number;
  totalMissionsCount: number;
  gameOverReason: 'wasted' | 'busted' | 'mission_failed' | 'story_complete' | null;
  gameOverDetails: string;
  mpConnected: boolean;
  mpRoom: string;
  mpPlayerCount: number;
  mpLatencyMs: number | null;
  mpTransport: 'ws' | 'relay' | 'offline';
  remotePeers: RemotePeerHudInfo[];
  // Gangstar-tier combat, nitro, syndicate empire & radio
  activeWeapon: WeaponId;
  unlockedWeapons: WeaponId[];
  ammoInMag: number;
  ammoMaxMag: number;
  isReloading: boolean;
  streetCred: number;
  rankTitle: string;
  rankLevel: number;
  ownedTerritoryIds: string[];
  empireIncomePerCycle: number;
  activeShowdownName: string | null;
  activeShowdownRivalsLeft: number;
  heistPhase: HeistPhase;
  heistTimerSec: number;
  nitroPct: number;
  isNitroActive: boolean;
  nitroLevel: number;
  armorLevel: number;
  radioStation: RadioStationId;
  hitMarkerActive: boolean;
  floatingPopups: Array<{ id: number; text: string; color: 'amber' | 'emerald' | 'red' | 'sky' }>;
  // Showcase demo mode, optional cinematic camera & mission completion card
  cinematicCamera?: boolean;
  showcaseMode?: boolean;
  showcaseStep?: number;
  lastCompletedMission?: {
    id: number;
    title: string;
    rewardMoney: number;
    nextTitle: string | null;
  } | null;
}
