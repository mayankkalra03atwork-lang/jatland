import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SoundEngine } from './audio';
import {
  HAWELI_SAFEHOUSE,
  createInitialFarmPlots,
  findNearestFarmPlot,
  harvestWithTractor,
  interactWithFarmPlot,
  stepFarmPlots,
} from './farming';
import {
  instantiateAnimatedAnimalGlb,
  instantiateRealNpcGlb,
  instantiateRealVehicleGlb,
  loadAndNormalizeGlb,
} from './glbLoader';
import {
  HAWELI_HORSE_SPAWN,
  INTERACTIVE_SPOTS,
  findNearestInteractiveSpot,
  getGroundHeightAt,
} from './worldFeatures';
import {
  BuiltInteriors,
  InteriorId,
  buildInteriors,
  clampPlayerToInterior,
  findNearestInteriorEntry,
  findNearestInteriorStation,
  getInteriorById,
} from './interiors';
import { BuiltDelhiStreetDetail, buildDelhiStreetDetail } from './delhiStreetDetail';
import {
  CP_VAULT_HEIST,
  HeistState,
  RADIO_STATIONS,
  RadioStationId,
  TERRITORIES,
  WEAPONS,
  WeaponId,
  calcEmpireIncome,
  createInitialHeistState,
  findBestAimTarget,
  getArmorDamageFactor,
  getNitroCapacity,
  getNitroSpeedBonus,
  getRankForCred,
  getUpgradeCost,
  stepHeistState,
} from './actionSystems';
import { ActionVisuals } from './actionVisuals';
import { UI_STRINGS } from './i18n';
import {
  createInitialMissionState,
  getActiveMissionDef,
  stepMissionState,
} from './missions';
import {
  NpcRig,
  PlayerRig,
  VehicleRig,
  buildNpcRig,
  buildPlayerRig,
  buildVehicleRig,
} from './models';
import { MultiplayerClient } from './multiplayer';
import {
  ChatMessage,
  MultiplayerTransport,
  RemotePlayerState,
  buildRoomInviteUrl,
  generateRoomCode,
  parseRoomFromSearch,
  sanitizePlayerName,
  sanitizeRoomCode,
} from './multiplayerProtocol';
import {
  InputControls,
  VEHICLE_CATALOG,
  resolveCircleAABB,
  stepPlayerPhysics,
  stepVehiclePhysics,
} from './physics';
import {
  DEFAULT_SETTINGS,
  INITIAL_SAVE_DATA,
  loadSaveGame,
  loadSettings,
  saveSettings,
  writeSaveGame,
} from './saveSystem';
import { createWorldTextures } from './textures';
import {
  DistrictId,
  FarmCropType,
  FarmPlotState,
  GameScreenMode,
  GameSettings,
  HudSnapshot,
  MissionState,
  PlayerRuntime,
  SaveData,
  Vec2,
  VehicleKind,
  VehicleRuntime,
  WeatherType,
} from './types';
import {
  DISTRICTS,
  ROADS,
  STATIC_COLLIDERS,
  findGpsRoute,
  getDistrictAt,
} from './worldLayout';
import { BuiltWorld, buildSouthDelhiWorld } from './worldBuilder';

// Use our custom sculpted Delhi NCR procedural vehicles (no cartoon low-poly GLB overrides)
const VEHICLE_GLB_URLS: Partial<Record<VehicleKind, string>> = {};

const HUMAN_NPC_GLB_URLS = [
  '/models/humans/man_Casual.glb',
  '/models/humans/man_Casual2.glb',
  '/models/humans/man_Farmer.glb',
  '/models/humans/man_Suit.glb',
  '/models/humans/woman_Casual.glb',
  '/models/humans/woman_Formal.glb',
  '/models/humans/woman_Suit.glb',
];

interface TrafficAgent {
  vehicle: VehicleRuntime;
  rig: VehicleRig;
  roadIndex: number;
  dir: 1 | -1;
  laneOffset: number;
  baseSpeed: number;
}

interface NpcAgent {
  x: number;
  z: number;
  heading: number;
  speed: number;
  walkPhase: number;
  rig: NpcRig;
  homeX: number;
  homeZ: number;
  roamRadius: number;
  panicTimer: number;
}

interface RemotePeerVisual {
  state: RemotePlayerState;
  playerRig: PlayerRig;
  vehicleRig: VehicleRig | null;
  vehicleKind: VehicleKind | null;
  curX: number;
  curY: number;
  curZ: number;
  curHeading: number;
  walkPhase: number;
  wheelSpin: number;
}

const _camDesiredPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();

export class SouthDelhiEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private world: BuiltWorld;
  private streetDetail: BuiltDelhiStreetDetail;
  private interiors: BuiltInteriors;
  private actionVisuals: ActionVisuals;
  private activeInteriorId: InteriorId | null = null;
  private safeClaimedAt = -999;
  private atmClaimedAt = -999;
  private cafePartyMode = false;
  private textures: ReturnType<typeof createWorldTextures>;
  private sound: SoundEngine;
  private mpClient: MultiplayerClient;
  private remotePeers = new Map<string, RemotePeerVisual>();
  private customMixers: THREE.AnimationMixer[] = [];
  private chatMessages: ChatMessage[] = [];
  private onChatUpdate?: (messages: ChatMessage[]) => void;
  private onToggleGarage?: () => void;
  private onToggleBlackMarket?: () => void;
  private mpConnected = false;
  private mpRoom = 'SOUTH-DELHI-1';
  private mpPlayerCount = 1;
  private mpLatencyMs: number | null = null;
  private mpTransport: MultiplayerTransport = 'offline';
  private mpReconnectDebounce: number | null = null;
  private lastMpSync = 0;

  private screenMode: GameScreenMode = 'title';
  private settings: GameSettings;
  private onHudUpdate: (hud: HudSnapshot) => void;

  private player: PlayerRuntime;
  private playerRig: PlayerRig;

  private vehicles: Array<{ state: VehicleRuntime; rig: VehicleRig }> = [];
  private traffic: TrafficAgent[] = [];
  private policeUnits: Array<{ state: VehicleRuntime; rig: VehicleRig }> = [];
  private npcs: NpcAgent[] = [];

  private missionState: MissionState;
  private money = 2500;
  private wantedLevel = 0;
  private wantedCooldown = 0;
  private bustTimer = 0;
  private timeOfDay = 15.25;
  private weather: WeatherType = 'clear';
  private unlockedVehicles: VehicleKind[] = ['suv_thar', 'tractor'];
  private unlockedWeapons: WeaponId[] = ['fists'];
  private activeWeapon: WeaponId = 'fists';
  private weaponCooldown = 0;
  private ammoByWeapon: Record<WeaponId, number> = { fists: 0, lathi: 0, pistol: 12, rifle: 30 };
  private reloadTimer = 0;
  private streetCred = 0;
  private ownedTerritoryIds: string[] = [];
  private activeShowdownId: string | null = null;
  private empireIncomeTimer = 0;
  private heistState: HeistState = createInitialHeistState();
  private nitroLevel = 1;
  private armorLevel = 1;
  private nitroEnergy = 100;
  private isNitroActive = false;
  private radioStation: RadioStationId = 'off';
  private hitMarkerTimer = 0;
  private floatingPopups: Array<{ id: number; text: string; color: 'amber' | 'emerald' | 'red' | 'sky'; ttl: number }> = [];
  private popupSeq = 1;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private pointerMoved = false;
  private farmPlots: FarmPlotState[] = createInitialFarmPlots();
  private horseGroup: THREE.Group | null = null;
  private horseMixer: THREE.AnimationMixer | null = null;
  private horseX = HAWELI_HORSE_SPAWN.x;
  private horseY = 0;
  private horseVy = 0;
  private horseZ = HAWELI_HORSE_SPAWN.z;
  private horseHeading = HAWELI_HORSE_SPAWN.heading;
  private horseSpeed = 0;
  private horsePhase = 0;
  private isRidingHorse = false;
  private selectedCrop: FarmCropType = 'wheat';
  private customWaypoint: Vec2 | null = null;
  private gameOverReason: HudSnapshot['gameOverReason'] = null;
  private gameOverDetails = '';
  private externalModalOpen = false;

  private toastMessage: string | null = null;
  private toastTimer = 0;

  // Showcase mode, cinematic camera & mission completion card
  private cinematicCamera = false;
  private showcaseMode = false;
  private showcaseStep = 0;
  private lastCompletedMission: HudSnapshot['lastCompletedMission'] = null;
  private missionCompleteTimer = 0;

  // Camera state
  private cameraYaw = 0;
  private cameraPitch = 0.24;
  private cameraZoomIndex = 1;
  private readonly zoomDistances = [5.2, 7.8, 11.2];
  private cameraShakeTrauma = 0;
  private isDraggingCamera = false;
  private activeCameraPointerId: number | null = null;
  private activeCameraPointerType = 'mouse';
  private lastPointerX = 0;
  private lastPointerY = 0;
  private raycaster = new THREE.Raycaster();

  // Input state (keyboard + multi-touch virtual joystick)
  private keysPressed = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;
  private touchHandbrake = false;
  private jumpJustPressed = false;
  private frameId = 0;
  private disposed = false;
  private lastTimestamp = 0;
  private elapsed = 0;
  private smoothedDt = 1 / 60;
  private frameCounter = 0;
  private lastShadowX = 1e9;
  private lastShadowZ = 1e9;
  private lastHudPush = 0;
  private gpsRecalcTimer = 0;
  private cachedGpsPath: Vec2[] = [];

  private resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    onHudUpdate: (hud: HudSnapshot) => void,
    initialScreen: GameScreenMode = 'title',
    onChatUpdate?: (messages: ChatMessage[]) => void,
    onToggleGarage?: () => void,
    onToggleBlackMarket?: () => void,
  ) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;
    this.screenMode = initialScreen;
    this.onChatUpdate = onChatUpdate;
    this.onToggleGarage = onToggleGarage;
    this.onToggleBlackMarket = onToggleBlackMarket;
    this.settings = loadSettings();
    if (typeof window !== 'undefined') {
      const urlRoom = parseRoomFromSearch(window.location.search);
      if (urlRoom) {
        this.settings.roomCode = urlRoom;
      }
      const urlName = new URLSearchParams(window.location.search).get('name');
      if (urlName && urlName.trim()) {
        this.settings.playerName = sanitizePlayerName(urlName);
      }
    }
    this.mpRoom = sanitizeRoomCode(this.settings.roomCode);
    this.sound = new SoundEngine(this.settings);

    // 1. Software WebGL probe
    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.applyGraphicsSettings();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    // 3. Scene, Camera & High-Contrast Golden-Blue Delhi PMREM IBL for automotive clearcoat gleam
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.25, 1050);
    const envScene = new THREE.Scene();
    const envSky = new Sky();
    envSky.scale.setScalar(1000);
    envSky.material.uniforms['turbidity'].value = 2.6;
    envSky.material.uniforms['rayleigh'].value = 0.85;
    envSky.material.uniforms['mieCoefficient'].value = 0.004;
    envSky.material.uniforms['mieDirectionalG'].value = 0.82;
    envSky.material.uniforms['sunPosition'].value.set(-0.48, 0.42, -0.72).normalize();
    envScene.add(envSky);

    const envGround = new THREE.Mesh(
      new THREE.CircleGeometry(600, 24),
      new THREE.MeshBasicMaterial({ color: 0x20242c }),
    );
    envGround.rotation.x = -Math.PI / 2;
    envGround.position.y = -2;
    envScene.add(envGround);

    // Crisp horizon sky-band & sunlit specular bounce strips so curved metal panels & glass pop!
    const envExtras: THREE.Mesh[] = [];
    const horizonRing = new THREE.Mesh(
      new THREE.CylinderGeometry(320, 320, 36, 32, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xffedd5,
        side: THREE.BackSide,
        transparent: true,
        opacity: 0.42,
      }),
    );
    horizonRing.position.y = 14;
    envScene.add(horizonRing);
    envExtras.push(horizonRing);

    const sunCard = new THREE.Mesh(
      new THREE.PlaneGeometry(180, 70),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }),
    );
    sunCard.position.set(-190, 145, -240);
    sunCard.lookAt(0, 0, 0);
    envScene.add(sunCard);
    envExtras.push(sunCard);

    const coolCard = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 85),
      new THREE.MeshBasicMaterial({ color: 0xdbeafe, side: THREE.DoubleSide }),
    );
    coolCard.position.set(220, 120, 160);
    coolCard.lookAt(0, 0, 0);
    envScene.add(coolCard);
    envExtras.push(coolCard);

    // Subtle dark-warm skyline blocks around the horizon for authentic urban clearcoat reflection contrast
    const blockGeo = new THREE.BoxGeometry(1, 1, 1);
    const blockMat = new THREE.MeshBasicMaterial({ color: 0x272a32 });
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const b = new THREE.Mesh(blockGeo, blockMat);
      const bh = 28 + (i % 4) * 18;
      b.scale.set(42, bh, 18);
      b.position.set(Math.cos(ang) * 280, bh * 0.5 - 4, Math.sin(ang) * 280);
      b.lookAt(0, bh * 0.5, 0);
      envScene.add(b);
      envExtras.push(b);
    }

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(envScene, 0.032).texture;
    envSky.geometry.dispose();
    envSky.material.dispose();
    envGround.geometry.dispose();
    (envGround.material as THREE.Material).dispose();
    blockGeo.dispose();
    blockMat.dispose();
    for (const m of envExtras) {
      if (m.geometry !== blockGeo) m.geometry.dispose();
      if (m.material !== blockMat) (m.material as THREE.Material).dispose();
    }
    pmrem.dispose();

    // Subtle half-resolution GPU Specular Gleam at dusk/night/rain
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, Math.floor(width * 0.5)), Math.max(1, Math.floor(height * 0.5))),
        0.22,
        0.28,
        0.88,
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    const maxAniso = this.isSoftwareGl ? 1 : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.textures = createWorldTextures(maxAniso);
    this.world = buildSouthDelhiWorld(this.scene, this.textures, maxAniso, this.isSoftwareGl);
    this.streetDetail = buildDelhiStreetDetail(this.textures, maxAniso, this.isSoftwareGl);
    this.world.root.add(this.streetDetail.root);
    this.actionVisuals = new ActionVisuals(this.textures.contactShadow);
    this.world.root.add(this.actionVisuals.root);
    this.actionVisuals.syncTerritoryColors(this.ownedTerritoryIds, this.heistState.phase === 'ready');
    this.interiors = buildInteriors(this.world.root, this.textures, maxAniso);
    this.scene.add(this.interiors.root);

    // 4. Player & Vehicles & Traffic & NPCs
    this.player = {
      x: INITIAL_SAVE_DATA.playerX,
      y: 0,
      z: INITIAL_SAVE_DATA.playerZ,
      vy: 0,
      heading: 0,
      speed: 0,
      walkPhase: 0,
      grounded: true,
      coyoteTimer: 0.1,
      jumpBufferTimer: 0,
      health: 100,
      stamina: 100,
      inVehicleId: null,
    };
    this.playerRig = buildPlayerRig(this.textures.contactShadow, {
      kurtaColor: this.settings.kurtaColor,
      hasPagdi: this.settings.hasPagdi,
    });
    this.scene.add(this.playerRig.group);
    this.attachRealPlayerGlb();

    this.missionState = createInitialMissionState([]);
    this.world.syncFarmVisuals(this.farmPlots);
    this.spawnWorldVehicles();
    this.spawnRideableGhodi();
    this.spawnAmbientTraffic();
    this.spawnNpcs();
    this.spawnPolicePool();
    this.applyAppearanceCustomization();

    // 5. Real-time WebSocket Multiplayer Client
    this.mpClient = new MultiplayerClient({
      onStatusChange: (connected, room, playerCount, latencyMs, transport) => {
        this.mpConnected = connected;
        this.mpRoom = room;
        this.mpPlayerCount = playerCount;
        this.mpLatencyMs = latencyMs;
        this.mpTransport = transport;
        this.pushHudSnapshot(true);
      },
      onPlayersSync: (players) => {
        const incomingIds = new Set(players.map((p) => p.id));
        for (const [id] of this.remotePeers) {
          if (!incomingIds.has(id)) this.removeRemotePeer(id);
        }
        for (const p of players) {
          this.upsertRemotePeer(p);
        }
        // If joining right on top of a friend at spawn, step cleanly side-by-side
        if (
          !this.player.inVehicleId &&
          players.some((p) => Math.hypot(p.x - this.player.x, p.z - this.player.z) < 1.8)
        ) {
          const offsetX = (players.length % 2 === 1 ? 1 : -1) * Math.min(3.4, 2.2 + (players.length - 1) * 0.6);
          const candidateX = this.player.x + offsetX;
          const resolved = resolveCircleAABB(candidateX, this.player.z, 0.55, STATIC_COLLIDERS);
          if (!resolved.hit) {
            this.player.x = candidateX;
          }
        }
      },
      onPlayerJoined: (player) => {
        this.upsertRemotePeer(player);
        this.showToast(UI_STRINGS[this.settings.language].playerJoinedToast(player.name));
      },
      onPlayerLeft: (playerId, name) => {
        this.removeRemotePeer(playerId);
        this.showToast(UI_STRINGS[this.settings.language].playerLeftToast(name));
      },
      onPlayerState: (player) => {
        this.upsertRemotePeer(player);
      },
      onChatHistory: (messages) => {
        this.chatMessages = messages;
        this.onChatUpdate?.([...this.chatMessages]);
      },
      onChatMessage: (message) => {
        this.chatMessages = [...this.chatMessages.slice(-24), message];
        this.onChatUpdate?.(this.chatMessages);
      },
      onRemoteHorn: (id, x, z) => {
        if (Math.hypot(x - this.player.x, z - this.player.z) < 95) {
          this.sound.playHorn();
        }
        const peer = this.remotePeers.get(id);
        if (peer) {
          this.showToast(`${peer.state.name} honked!`);
        }
      },
    });
    this.connectMultiplayer();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 6. Listeners
    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.pushHudSnapshot(true);
    this.lastTimestamp = performance.now();
    this.tick();
  }

  private applyGraphicsSettings(): void {
    const q = this.settings.graphics;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (q === 'low') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
    } else if (q === 'medium') {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.renderer.shadowMap.autoUpdate = false;
      this.resizeSunShadowMap(1024);
      this.renderer.shadowMap.needsUpdate = true;
    } else {
      // Cap DPR to 1.25 for silky high-FPS even on Retina/high-DPI laptops & phones
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.renderer.shadowMap.autoUpdate = false;
      this.resizeSunShadowMap(2048);
      this.renderer.shadowMap.needsUpdate = true;
    }
  }

  private resizeSunShadowMap(size: number): void {
    if (!this.world?.sunLight) return;
    const shadow = this.world.sunLight.shadow;
    if (shadow.mapSize.x === size && shadow.mapSize.y === size) return;
    shadow.mapSize.set(size, size);
    if (shadow.map) {
      shadow.map.dispose();
      shadow.map = null;
    }
  }

  private spawnRideableGhodi(): void {
    void instantiateAnimatedAnimalGlb(
      '/models/farm/horse.glb',
      1.78,
      /Idle|Eating|Walk/i,
      !this.isSoftwareGl,
    )
      .then(({ group, mixer }) => {
        if (this.disposed) return;
        group.position.set(this.horseX, 0.08, this.horseZ);
        group.rotation.y = this.horseHeading;
        this.scene.add(group);
        this.horseGroup = group;
        this.horseMixer = mixer;
      })
      .catch(() => {});
  }

  private attachRealPlayerGlb(): void {
    const hexNum = parseInt((this.settings.kurtaColor || '#f8fafc').replace('#', ''), 16);
    void instantiateRealNpcGlb(
      '/models/humans/man_Casual.glb',
      1.78,
      !this.isSoftwareGl,
      Number.isFinite(hexNum) ? hexNum : undefined,
      /^Purple$/i,
    )
      .then((res) => {
        if (this.disposed) return;
        this.playerRig.customSlot.clear();
        this.playerRig.customSlot.add(res.root);
        this.playerRig.proceduralGroup.visible = false;
        this.playerRig.updateRealPose = res.updatePose;
      })
      .catch(() => {});
  }

  private attachRealVehicleGlb(kind: VehicleKind, rig: VehicleRig, colorOverride?: string): void {
    const url = VEHICLE_GLB_URLS[kind];
    if (!url) return;
    const spec = VEHICLE_CATALOG[kind];
    void instantiateRealVehicleGlb(
      url,
      { width: spec.width, height: spec.height, length: spec.length },
      !this.isSoftwareGl,
      colorOverride,
    )
      .then((res) => {
        if (this.disposed) return;
        rig.customSlot.clear();
        rig.customSlot.add(res.root);
        rig.proceduralChassis.visible = false;
        rig.proceduralWheelGroup.visible = false;
        if (res.wheels.length > 0) {
          rig.wheels = res.wheels;
        }
        if (res.frontSteerPivots.length > 0) {
          rig.frontSteerPivots = res.frontSteerPivots;
        }
        rig.wheelSpinSign = 1;
      })
      .catch(() => {});
  }

  private spawnWorldVehicles(): void {
    const placements: Array<{
      id: string;
      kind: VehicleKind;
      x: number;
      z: number;
      heading: number;
      color?: string;
    }> = [
      // First usable Olive Desi Gypsy 4x4 & Kala Sher Thar flanking the main spawn road!
      { id: 'v_hk_gypsy', kind: 'vip_gypsy', x: -4.8, z: 10.2, heading: 0.22, color: '#6f7354' },
      { id: 'v_hk_thar', kind: 'suv_thar', x: 4.4, z: 8.6, heading: -0.18, color: this.settings.tharColor },
      // Swaraj 855 Tractor parked inside Choudhary Jat Haweli Chhappar Shed facing the Khet!
      { id: 'v_haweli_tractor', kind: 'tractor', x: -88, z: 75, heading: Math.PI, color: '#1d4ed8' },
      { id: 'v_hk_auto', kind: 'auto_rickshaw', x: -4.2, z: -2, heading: Math.PI },
      { id: 'v_hk_erick', kind: 'e_rickshaw', x: 4.8, z: 1.5, heading: Math.PI * 0.85 },
      // Royal Bullet 350 motorcycle + Sedan + Hatchback right along Hauz Khas lane so all 5 vehicle types are ready!
      { id: 'v_hk_bike', kind: 'motorcycle', x: 6.2, z: 12.8, heading: 0.25 },
      { id: 'v_hk_sedan', kind: 'sedan', x: -5.2, z: 22.0, heading: 0.08, color: '#cbd5e1' },
      { id: 'v_hk_hatch', kind: 'hatchback', x: 5.2, z: 22.5, heading: -0.08, color: '#2563eb' },
      { id: 'v_gk_scorpio', kind: 'suv_scorpio', x: 235, z: -135, heading: Math.PI / 2, color: '#f8fafc' },
      { id: 'v_gk_scooter', kind: 'scooter', x: 196, z: -135, heading: -0.3 },
      { id: 'v_saket_sports', kind: 'sports', x: 212, z: 195, heading: 0, color: '#f59e0b' },
      { id: 'v_saket_sedan', kind: 'sedan', x: 194, z: 145, heading: Math.PI },
      { id: 'v_meh_hatch', kind: 'hatchback', x: -194, z: 220, heading: 0 },
      { id: 'v_meh_auto', kind: 'auto_rickshaw', x: -206, z: 150, heading: Math.PI / 2 },
      { id: 'v_vk_bus', kind: 'city_bus', x: -232, z: -140, heading: 0 },
      // Extended Delhi NCR Badmashi Fleet parked across all NCR hubs!
      { id: 'v_ggn_fortuner', kind: 'suv_fortuner', x: -514, z: 205, heading: 0, color: '#f1f5f9' },
      { id: 'v_ggn_gwagon', kind: 'suv_gwagon', x: -526, z: 195, heading: Math.PI, color: '#1a1b1f' },
      { id: 'v_ggn_duke', kind: 'ktm_duke', x: -516, z: 235, heading: 0.3 },
      { id: 'v_cp_endeavour', kind: 'suv_endeavour', x: -35, z: -504, heading: Math.PI / 2, color: '#121316' },
      { id: 'v_od_omni', kind: 'omni_van', x: 175, z: -584, heading: -Math.PI / 2, color: '#e7e5e4' },
      { id: 'v_od_erick', kind: 'e_rickshaw', x: 194, z: -576, heading: Math.PI / 2 },
      { id: 'v_noida_truck', kind: 'delivery_truck', x: 514, z: -85, heading: 0 },
      { id: 'v_gzb_bolero', kind: 'suv_bolero', x: 514, z: -495, heading: 0, color: '#e5e7eb' },
      { id: 'v_fbd_splendor', kind: 'splendor', x: 205, z: 534, heading: Math.PI / 2 },
      { id: 'v_lutyens_gypsy', kind: 'vip_gypsy', x: 84, z: -346, heading: 0, color: '#6f7354' },
    ];

    for (const p of placements) {
      const spec = VEHICLE_CATALOG[p.kind];
      const state: VehicleRuntime = {
        id: p.id,
        spec,
        x: p.x,
        y: 0,
        z: p.z,
        heading: p.heading,
        speed: 0,
        lateralVel: 0,
        steerAngle: 0,
        wheelSpin: 0,
        pitch: 0,
        roll: 0,
        health: 100,
        isPlayerDriven: false,
        colorOverride: p.color,
      };
      const rig = buildVehicleRig(spec, this.textures.contactShadow, p.color);
      rig.group.position.set(p.x, 0, p.z);
      rig.group.rotation.y = p.heading;
      this.scene.add(rig.group);
      this.attachRealVehicleGlb(p.kind, rig, p.color);
      this.vehicles.push({ state, rig });
    }
  }

  private spawnAmbientTraffic(): void {
    const trafficSpecs: Array<{ kind: VehicleKind; roadIdx: number; dir: 1 | -1; color?: string }> = [
      { kind: 'auto_rickshaw', roadIdx: 2, dir: 1 },
      { kind: 'sedan', roadIdx: 2, dir: -1, color: '#94a3b8' },
      { kind: 'hatchback', roadIdx: 3, dir: 1, color: '#dc2626' },
      { kind: 'motorcycle', roadIdx: 3, dir: -1 },
      { kind: 'city_bus', roadIdx: 9, dir: 1 },
      { kind: 'auto_rickshaw', roadIdx: 9, dir: -1 },
      { kind: 'suv_scorpio', roadIdx: 6, dir: 1, color: '#1e293b' },
      { kind: 'scooter', roadIdx: 10, dir: -1 },
      { kind: 'sedan', roadIdx: 12, dir: 1, color: '#f8fafc' },
      { kind: 'hatchback', roadIdx: 15, dir: -1, color: '#0284c7' },
      { kind: 'auto_rickshaw', roadIdx: 16, dir: 1 },
      { kind: 'motorcycle', roadIdx: 13, dir: -1 },
      // Extended NCR highway & bazaar traffic
      { kind: 'suv_fortuner', roadIdx: 19, dir: 1, color: '#f8fafc' },
      { kind: 'suv_endeavour', roadIdx: 20, dir: -1, color: '#18181b' },
      { kind: 'e_rickshaw', roadIdx: 23, dir: 1 },
      { kind: 'omni_van', roadIdx: 23, dir: -1, color: '#e7e5e4' },
      { kind: 'suv_gwagon', roadIdx: 25, dir: 1, color: '#18181b' },
      { kind: 'ktm_duke', roadIdx: 26, dir: -1 },
      { kind: 'delivery_truck', roadIdx: 29, dir: 1 },
      { kind: 'suv_bolero', roadIdx: 30, dir: -1, color: '#e5e7eb' },
      { kind: 'splendor', roadIdx: 32, dir: 1 },
      { kind: 'vip_gypsy', roadIdx: 21, dir: -1, color: '#6f7354' },
      { kind: 'delivery_truck', roadIdx: 34, dir: 1 },
      { kind: 'city_bus', roadIdx: 35, dir: -1 },
    ];

    trafficSpecs.forEach((item, i) => {
      const road = ROADS[item.roadIdx % ROADS.length];
      const spec = VEHICLE_CATALOG[item.kind];
      const isH = Math.abs(road.x2 - road.x1) >= Math.abs(road.z2 - road.z1);
      const t = ((i * 29) % 100) / 100;
      const laneOffset = item.dir * 3.4;
      const x = isH ? road.x1 + (road.x2 - road.x1) * t : road.x1 + laneOffset;
      const z = isH ? road.z1 + laneOffset : road.z1 + (road.z2 - road.z1) * t;
      const heading = isH ? (item.dir === 1 ? -Math.PI / 2 : Math.PI / 2) : item.dir === 1 ? Math.PI : 0;

      const vehicle: VehicleRuntime = {
        id: `traffic_${i}`,
        spec,
        x,
        y: 0,
        z,
        heading,
        speed: 10,
        lateralVel: 0,
        steerAngle: 0,
        wheelSpin: 0,
        pitch: 0,
        roll: 0,
        health: 100,
        isPlayerDriven: false,
        colorOverride: item.color,
      };
      const rig = buildVehicleRig(spec, this.textures.contactShadow, item.color);
      rig.group.position.set(x, 0, z);
      rig.group.rotation.y = heading;
      this.scene.add(rig.group);
      this.attachRealVehicleGlb(item.kind, rig);
      this.traffic.push({
        vehicle,
        rig,
        roadIndex: item.roadIdx % ROADS.length,
        dir: item.dir,
        laneOffset,
        baseSpeed:
          item.kind === 'city_bus' || item.kind === 'delivery_truck'
            ? 9
            : item.kind === 'auto_rickshaw' || item.kind === 'e_rickshaw'
              ? 8.5
              : 13.5,
      });
    });
  }

  private spawnNpcs(): void {
    const shirtPalette = [0xf59e0b, 0x0ea5e9, 0x10b981, 0xec4899, 0xf8fafc, 0xa855f7, 0xdc2626];
    const hubs: Array<{ x: number; z: number; count: number; radius: number; isFarm?: boolean }> = [
      { x: 0, z: -15, count: 14, radius: 34 }, // Hauz Khas cafes bustling street
      { x: 0, z: 22, count: 8, radius: 22 }, // Right around spawn & Chai stall
      { x: -96, z: 78, count: 4, radius: 18, isFarm: true }, // Choudhary Jat Ki Haweli & Khet helpers
      { x: 235, z: -138, count: 7, radius: 28 }, // GK M-Block
      { x: 205, z: 180, count: 7, radius: 32 }, // Saket Mall
      { x: -200, z: 205, count: 6, radius: 28 }, // Mehrauli
      { x: -220, z: -150, count: 6, radius: 28 }, // Vasant Kunj
      // Extended Delhi NCR Crowds
      { x: 180, z: -578, count: 14, radius: 38 }, // Old Delhi Chandni Chowk Bazaar
      { x: -40, z: -498, count: 8, radius: 34 }, // Connaught Place
      { x: 20, z: -344, count: 6, radius: 30 }, // India Gate lawns
      { x: -518, z: 220, count: 8, radius: 34 }, // Gurgaon CyberHub
      { x: 518, z: -100, count: 6, radius: 32 }, // Noida Sec 18
      { x: 515, z: -495, count: 5, radius: 28 }, // Ghaziabad Indirapuram
      { x: 210, z: 536, count: 5, radius: 28 }, // Faridabad
    ];

    let idx = 0;
    for (const h of hubs) {
      for (let i = 0; i < h.count; i++) {
        const ang = (i / h.count) * Math.PI * 2;
        const x = h.x + Math.cos(ang) * (h.radius * 0.45);
        const z = h.z + Math.sin(ang) * (h.radius * 0.45);
        const shirtHex = shirtPalette[idx % shirtPalette.length];
        const rig = buildNpcRig(this.textures.contactShadow, shirtHex);
        rig.group.position.set(x, 0, z);
        this.scene.add(rig.group);

        const modelUrl = h.isFarm
          ? i % 2 === 0
            ? '/models/humans/man_Farmer.glb'
            : '/models/humans/woman_Worker.glb'
          : HUMAN_NPC_GLB_URLS[idx % HUMAN_NPC_GLB_URLS.length];

        void instantiateRealNpcGlb(modelUrl, 1.72, !this.isSoftwareGl, shirtHex)
          .then((visual) => {
            if (this.disposed) return;
            rig.realNpcSlot.clear();
            rig.realNpcSlot.add(visual.root);
            rig.proceduralBody.visible = false;
            rig.updateRealPose = visual.updatePose;
          })
          .catch(() => {});

        this.npcs.push({
          x,
          z,
          heading: ang + Math.PI / 2,
          speed: 1.55 + (idx % 3) * 0.3,
          walkPhase: idx * 1.3,
          rig,
          homeX: h.x,
          homeZ: h.z,
          roamRadius: h.radius,
          panicTimer: 0,
        });
        idx++;
      }
    }
  }

  private spawnPolicePool(): void {
    for (let i = 0; i < 3; i++) {
      const spec = VEHICLE_CATALOG.police;
      const state: VehicleRuntime = {
        id: `police_${i}`,
        spec,
        x: 90 + i * 15,
        y: 0,
        z: 20,
        heading: 0,
        speed: 0,
        lateralVel: 0,
        steerAngle: 0,
        wheelSpin: 0,
        pitch: 0,
        roll: 0,
        health: 100,
        isPlayerDriven: false,
        isPolice: true,
        sirenOn: false,
      };
      const rig = buildVehicleRig(spec, this.textures.contactShadow);
      rig.group.visible = false;
      this.scene.add(rig.group);
      this.attachRealVehicleGlb('police', rig);
      this.policeUnits.push({ state, rig });
    }
  }

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.handleContextLost);

    (window as unknown as Record<string, unknown>).__sdDebug = {
      teleport: (x: number, z: number, heading = Math.PI) => {
        if (this.player.inVehicleId) {
          const v = this.vehicles.find((item) => item.state.id === this.player.inVehicleId);
          if (v) {
            v.state.x = x;
            v.state.z = z;
            v.state.heading = heading;
            v.state.speed = 0;
          }
        }
        this.player.x = x;
        this.player.z = z;
        this.player.heading = heading;
        this.cameraYaw = heading;
        this.cameraPitch = 0.25;
        this.playerRig.group.position.set(x, 0, z);
        this.playerRig.group.rotation.y = heading;
        this.snapFollowCamera();
        this.pushHudSnapshot(true);
      },
      getHud: () => ({
        x: this.player.x,
        z: this.player.z,
        money: this.money,
        inVehicleId: this.player.inVehicleId,
        selectedCrop: this.selectedCrop,
      }),
      getPerf: () => ({
        calls: this.renderer.info.render.calls,
        triangles: this.renderer.info.render.triangles,
        geometries: this.renderer.info.memory.geometries,
        textures: this.renderer.info.memory.textures,
        isSoftwareGl: this.isSoftwareGl,
        shadowEnabled: this.renderer.shadowMap.enabled,
        dpr: this.renderer.getPixelRatio(),
      }),
      spawnVehicle: (kind: VehicleKind) => this.spawnVehicleByKind(kind),
      fastTravel: (districtId: DistrictId) => this.fastTravelToDistrict(districtId),
      fastTravelLandmark: (spotId: string) => this.fastTravelToLandmark(spotId),
      enterInterior: (id: InteriorId) => this.enterInterior(id),
      exitInterior: () => this.exitInterior(),
      mountHorse: () => {
        if (this.activeInteriorId) this.exitInterior();
        this.isRidingHorse = true;
        this.player.inVehicleId = null;
        this.player.x = this.horseX;
        this.player.z = this.horseZ;
        this.playerRig.group.visible = false;
        this.sound.playHorseNeigh();
        this.snapFollowCamera();
        this.pushHudSnapshot(true);
      },
      openMap: () => this.setScreenMode('map'),
      selectWeapon: (w: WeaponId) => this.selectWeapon(w),
      buyWeapon: (w: WeaponId) => this.buyOrEquipWeapon(w),
      attack: () => this.performWeaponAttack(),
      startTerritory: (id: string) => this.startTerritoryShowdown(id),
      startHeist: () => this.startBankHeist(),
      cycleRadio: () => this.cycleRadioStation(),
      setHealth: (hp: number) => {
        this.player.health = Math.max(0, Math.min(100, hp));
        if (this.player.health <= 0) this.triggerWasted();
        else this.pushHudSnapshot(true);
      },
      getQaState: () => ({
        screen: this.screenMode,
        health: this.player.health,
        ammo: this.ammoByWeapon[this.activeWeapon],
        activeWeapon: this.activeWeapon,
        activeInteriorId: this.activeInteriorId,
        activeShowdownId: this.activeShowdownId,
        rivalsCount: this.actionVisuals.rivals.length,
        wantedLevel: this.wantedLevel,
        gameOverReason: this.gameOverReason,
        externalModalOpen: this.externalModalOpen,
        x: this.player.x,
        z: this.player.z,
      }),
    };
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
  };

  private clearActiveInputs(): void {
    this.keysPressed.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchSprint = false;
    this.touchHandbrake = false;
    this.jumpJustPressed = false;
    this.isDraggingCamera = false;
    this.activeCameraPointerId = null;
  }

  private handleWindowBlur = () => {
    this.clearActiveInputs();
  };

  private handleVisibilityChange = () => {
    if (document.hidden) {
      this.clearActiveInputs();
    }
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (this.screenMode !== 'playing' || this.externalModalOpen) return;
    if (this.activeCameraPointerId !== null) return;
    this.sound.unlock();
    this.activeCameraPointerId = e.pointerId;
    this.activeCameraPointerType = e.pointerType || 'mouse';
    this.isDraggingCamera = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
    this.pointerMoved = false;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.isDraggingCamera || e.pointerId !== this.activeCameraPointerId) return;
    if (this.screenMode !== 'playing' || this.externalModalOpen) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    if (Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY) > 6) {
      this.pointerMoved = true;
    }

    const touchBoost = this.activeCameraPointerType === 'touch' ? 1.45 : 1.0;
    const sens = 0.0055 * this.settings.mouseSensitivity * touchBoost;
    this.cameraYaw -= dx * sens;
    this.cameraPitch = THREE.MathUtils.clamp(this.cameraPitch + dy * sens, 0.06, 0.85);
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (this.activeCameraPointerId !== null && e.pointerId !== this.activeCameraPointerId) return;
    const wasMouse = this.activeCameraPointerType !== 'touch';
    if (
      wasMouse &&
      this.isDraggingCamera &&
      !this.pointerMoved &&
      e.type !== 'pointercancel' &&
      this.screenMode === 'playing' &&
      !this.activeInteriorId &&
      !this.externalModalOpen
    ) {
      this.performWeaponAttack();
    }
    this.isDraggingCamera = false;
    this.activeCameraPointerId = null;
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.screenMode !== 'playing' || this.externalModalOpen) return;
    if (e.deltaY > 0) {
      this.cameraZoomIndex = Math.min(this.zoomDistances.length - 1, this.cameraZoomIndex + 1);
    } else if (e.deltaY < 0) {
      this.cameraZoomIndex = Math.max(0, this.cameraZoomIndex - 1);
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (this.externalModalOpen) return;

    const code = e.code;

    if (this.screenMode === 'title') {
      if (code === 'Enter' || code === 'Space') {
        e.preventDefault();
        this.startNewGame();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyP') {
      if (this.screenMode === 'playing') {
        this.setScreenMode('paused');
        return;
      } else if (this.screenMode === 'paused' || this.screenMode === 'map') {
        this.setScreenMode('playing');
        return;
      }
    }

    if (code === 'KeyM') {
      if (this.screenMode === 'playing') {
        this.setScreenMode('map');
        return;
      } else if (this.screenMode === 'map') {
        this.setScreenMode('playing');
        return;
      }
    }

    if (this.screenMode !== 'playing') return;

    this.sound.unlock();
    if (!e.repeat) {
      if (code === 'Space') this.jumpJustPressed = true;
      if (code === 'KeyE') this.handleInteract();
      if (code === 'KeyF') this.toggleVehicleEntry();
      if (code === 'KeyB') this.onToggleBlackMarket?.();
      if (code === 'KeyK') this.toggleSelectedCrop();
      if (code === 'KeyH') this.triggerHorn();
      if (code === 'KeyQ') this.cycleRadioStation();
      if (code === 'KeyJ' || code === 'KeyX') this.performWeaponAttack();
      if (code === 'Digit1') this.selectWeapon('fists');
      if (code === 'Digit2') this.selectWeapon('lathi');
      if (code === 'Digit3') this.selectWeapon('pistol');
      if (code === 'Digit4') this.selectWeapon('rifle');
      if (code === 'KeyC') {
        this.cameraZoomIndex = (this.cameraZoomIndex + 1) % this.zoomDistances.length;
      }
      if (code === 'KeyV') this.toggleCinematicCamera();
      if (code === 'KeyT') this.cycleTimeOfDay();
      if (code === 'KeyU') this.toggleWeather();
      if (code === 'KeyR') {
        const wDef = WEAPONS[this.activeWeapon];
        if (!wDef.isMelee && this.ammoByWeapon[this.activeWeapon] < wDef.magSize) {
          this.startReload();
        } else {
          this.cycleRadioStation();
        }
      }
      if (code === 'KeyG') this.onToggleGarage?.();
    }

    this.keysPressed.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysPressed.delete(e.code);
  };

  // --- Public Game Controls Called by React UI ---

  public setExternalModalOpen(open: boolean): void {
    this.externalModalOpen = open;
    if (open) {
      this.clearActiveInputs();
    }
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMoveX = Math.max(-1, Math.min(1, x));
    this.touchMoveY = Math.max(-1, Math.min(1, y));
  }

  public setTouchSprint(active: boolean): void {
    this.touchSprint = active;
  }

  public setTouchHandbrake(active: boolean): void {
    this.touchHandbrake = active;
  }

  public triggerTouchJump(): void {
    if (this.screenMode !== 'playing' || this.externalModalOpen) return;
    this.sound.unlock();
    this.jumpJustPressed = true;
  }

  public triggerTouchInteract(): void {
    if (this.screenMode !== 'playing' || this.externalModalOpen) return;
    this.sound.unlock();
    this.handleInteract();
  }

  public triggerTouchVehicleToggle(): void {
    if (this.screenMode !== 'playing' || this.externalModalOpen) return;
    this.sound.unlock();
    this.toggleVehicleEntry();
  }

  public triggerTouchReload(): void {
    if (this.screenMode !== 'playing' || this.externalModalOpen) return;
    const wDef = WEAPONS[this.activeWeapon];
    if (!wDef.isMelee && this.ammoByWeapon[this.activeWeapon] < wDef.magSize) {
      this.sound.unlock();
      this.startReload();
    }
  }

  public cycleCameraZoom(): void {
    this.cameraZoomIndex = (this.cameraZoomIndex + 1) % this.zoomDistances.length;
  }

  public toggleCinematicCamera(): void {
    this.cinematicCamera = !this.cinematicCamera;
    this.showToast(this.cinematicCamera ? 'Cinematic Camera ON [V]' : 'Standard Camera [V]');
    this.pushHudSnapshot(true);
  }

  public startShowcaseMode(): void {
    this.startNewGame(true);
    this.showcaseMode = true;
    this.showcaseStep = 1; // Step 0 is Main Menu; entering starts at Step 1 (City Arrival)
    this.cinematicCamera = true;
    this.showToast('Showcase Mode active — full controls stay live! Press [V] for camera.');
    this.pushHudSnapshot(true);
  }

  public stopShowcaseMode(): void {
    this.showcaseMode = false;
    this.cinematicCamera = false;
    this.pushHudSnapshot(true);
  }

  public setShowcaseStep(step: number): void {
    const clamped = Math.max(1, Math.min(8, step));
    this.showcaseStep = clamped;
    if (clamped === 1) {
      // City Arrival — Golden-hour Hauz Khas overview with player & fleet
      this.cinematicCamera = true;
      this.timeOfDay = 16.4;
      this.weather = 'clear';
    } else if (clamped === 2) {
      // Walking around the environment
      this.cinematicCamera = false;
    } else if (clamped === 3) {
      // Buildings & Streets — elevated sweep
      this.cinematicCamera = true;
      this.timeOfDay = 17.6;
    } else if (clamped === 4) {
      // Enter a Vehicle — point player near Black Thar / Bullet / Gypsy
      this.cinematicCamera = false;
      if (!this.player.inVehicleId) {
        this.showToast('Walk next to Thar, Gypsy, Bullet, Auto, Sedan or Hatch & press [F]!');
      }
    } else if (clamped === 5) {
      // Drive through the city (auto-seat in Thar if not in a vehicle!)
      if (!this.player.inVehicleId) {
        const thar = this.vehicles.find((v) => v.state.id === 'v_hk_thar');
        if (thar) {
          this.player.inVehicleId = thar.state.id;
          thar.state.isPlayerDriven = true;
          this.player.x = thar.state.x;
          this.player.z = thar.state.z;
          this.player.heading = thar.state.heading;
          this.showToast('Entered Kala Sher 4x4 Thar! Drive with WASD + Shift Nitro.');
        }
      }
      this.cinematicCamera = false;
    } else if (clamped === 6) {
      // Living city: pedestrians, vendors & traffic (dusk city lights showcase!)
      this.timeOfDay = 18.8;
      this.cinematicCamera = true;
    } else if (clamped === 7) {
      // Complete Mission 1 (Social Cafe -> Fort Gate -> Lakefront)
      this.timeOfDay = 15.8;
      this.cinematicCamera = false;
      this.showToast('Follow the golden beacon to complete Mission 1 (₹5,000 reward)!');
    } else if (clamped === 8) {
      // Final Gameplay HUD showcase
      this.cinematicCamera = false;
      this.timeOfDay = 16.0;
    }
    this.pushHudSnapshot(true);
  }

  public dismissMissionComplete(): void {
    this.lastCompletedMission = null;
    this.missionCompleteTimer = 0;
    this.pushHudSnapshot(true);
  }

  private exitActiveInteriorSilently(): void {
    if (!this.activeInteriorId) return;
    this.activeInteriorId = null;
    this.interiors.setActiveInterior(null);
    this.world.root.visible = true;
    this.setOutdoorDynamicVisibility(true);
  }

  private clearPoliceUnits(): void {
    this.wantedLevel = 0;
    this.wantedCooldown = 0;
    this.bustTimer = 0;
    this.policeUnits.forEach((p) => {
      p.state.sirenOn = false;
      p.state.speed = 0;
      p.rig.group.visible = false;
    });
  }

  private triggerWasted(): void {
    if (this.screenMode === 'gameover') return;
    this.player.health = 0;
    this.externalModalOpen = false;
    this.keysPressed.clear();
    this.isDraggingCamera = false;
    this.isNitroActive = false;
    this.toastMessage = null;
    this.toastTimer = 0;
    this.clearPoliceUnits();
    this.actionVisuals.clearAll();
    this.activeShowdownId = null;
    this.heistState = createInitialHeistState();
    this.actionVisuals.syncTerritoryColors(this.ownedTerritoryIds, true);
    this.gameOverReason = 'wasted';
    const fee = Math.min(250, this.money);
    this.money = Math.max(0, this.money - fee);
    this.gameOverDetails =
      this.settings.language === 'en'
        ? `Knocked out in action. AIIMS hospital fee: ₹${fee}.`
        : `आप बेहोश हो गए! AIIMS अस्पताल का खर्च: ₹${fee}.`;
    this.sound.playMissionPing(false);
    this.setScreenMode('gameover');
  }

  public startNewGame(fromUserGesture = true): void {
    if (fromUserGesture) {
      this.sound.unlock();
    }
    this.exitActiveInteriorSilently();
    this.actionVisuals.clearAll();
    this.clearPoliceUnits();
    this.isRidingHorse = false;
    this.horseSpeed = 0;
    this.player = {
      x: INITIAL_SAVE_DATA.playerX,
      y: 0,
      z: INITIAL_SAVE_DATA.playerZ,
      vy: 0,
      heading: 0,
      speed: 0,
      walkPhase: 0,
      grounded: true,
      coyoteTimer: 0.1,
      jumpBufferTimer: 0,
      health: 100,
      stamina: 100,
      inVehicleId: null,
    };
    this.money = INITIAL_SAVE_DATA.money;
    this.unlockedWeapons = ['fists'];
    this.activeWeapon = 'fists';
    this.ammoByWeapon = { fists: 0, lathi: 0, pistol: 12, rifle: 30 };
    this.reloadTimer = 0;
    this.weaponCooldown = 0;
    this.hitMarkerTimer = 0;
    this.floatingPopups = [];
    this.empireIncomeTimer = 0;
    this.streetCred = 0;
    this.ownedTerritoryIds = [];
    this.activeShowdownId = null;
    this.heistState = createInitialHeistState();
    this.nitroLevel = 1;
    this.armorLevel = 1;
    this.nitroEnergy = 100;
    this.isNitroActive = false;
    this.actionVisuals.syncTerritoryColors([], true);
    this.timeOfDay = INITIAL_SAVE_DATA.timeOfDay;
    this.weather = 'clear';
    this.unlockedVehicles = ['suv_thar', 'tractor'];
    this.farmPlots = createInitialFarmPlots();
    this.world.syncFarmVisuals(this.farmPlots);
    this.missionState = createInitialMissionState([]);
    this.customWaypoint = null;
    this.gameOverReason = null;
    this.externalModalOpen = false;
    this.cameraYaw = 0;
    this.cameraPitch = 0.24;

    // Reset Thar SUV & Olive Gypsy cleanly flanking spawn road & Swaraj Tractor inside Jat Haweli shed
    const gypsy = this.vehicles.find((v) => v.state.id === 'v_hk_gypsy');
    if (gypsy) {
      gypsy.state.x = -4.8;
      gypsy.state.z = 10.2;
      gypsy.state.heading = 0.22;
      gypsy.state.speed = 0;
      gypsy.state.health = 100;
      gypsy.state.isPlayerDriven = false;
    }
    const thar = this.vehicles.find((v) => v.state.id === 'v_hk_thar');
    if (thar) {
      thar.state.x = 4.4;
      thar.state.z = 8.6;
      thar.state.heading = -0.18;
      thar.state.speed = 0;
      thar.state.health = 100;
      thar.state.isPlayerDriven = false;
    }
    const tractor = this.vehicles.find((v) => v.state.id === 'v_haweli_tractor');
    if (tractor) {
      tractor.state.x = -88;
      tractor.state.z = 75;
      tractor.state.heading = Math.PI;
      tractor.state.speed = 0;
      tractor.state.health = 100;
      tractor.state.isPlayerDriven = false;
    }

    this.playerRig.group.visible = true;
    this.playerRig.group.position.set(this.player.x, 0, this.player.z);
    this.playerRig.group.rotation.y = 0;
    this.snapFollowCamera();

    this.setScreenMode('playing');
    this.showToast(UI_STRINGS[this.settings.language].welcomeToast);
  }

  private snapFollowCamera(): void {
    const interiorDef = getInteriorById(this.activeInteriorId);
    const baseDist = interiorDef ? 5.6 : this.zoomDistances[this.cameraZoomIndex];
    const pitch = interiorDef ? 0.08 : this.cameraPitch;
    const targetY = this.player.y + (interiorDef ? 1.8 : 1.5);
    const horizDist = Math.cos(pitch) * baseDist;
    const vertDist = Math.sin(pitch) * baseDist;
    let cx = this.player.x + Math.sin(this.cameraYaw) * horizDist;
    let cy = targetY + vertDist;
    let cz = this.player.z + Math.cos(this.cameraYaw) * horizDist;
    if (interiorDef) {
      cx = Math.max(interiorDef.originX - interiorDef.width * 0.5 + 0.55, Math.min(interiorDef.originX + interiorDef.width * 0.5 - 0.55, cx));
      cz = Math.max(interiorDef.originZ - interiorDef.depth * 0.5 + 0.55, Math.min(interiorDef.originZ + interiorDef.depth * 0.5 - 0.55, cz));
      cy = Math.max(1.2, Math.min(interiorDef.height - 0.45, cy));
    }
    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(this.player.x, targetY, this.player.z);
  }

  public continueSavedGame(): boolean {
    const save = loadSaveGame();
    if (!save) return false;
    this.sound.unlock();
    this.exitActiveInteriorSilently();
    this.actionVisuals.clearAll();
    this.clearPoliceUnits();
    this.isRidingHorse = false;
    this.horseSpeed = 0;
    this.player.x = save.playerX;
    this.player.z = save.playerZ;
    this.player.y = 0;
    this.player.vy = 0;
    this.player.speed = 0;
    this.player.heading = save.playerHeading;
    this.player.health = 100;
    this.player.stamina = 100;
    this.player.inVehicleId = null;
    this.money = save.money;
    this.timeOfDay = save.timeOfDay;
    this.weather = save.weather;
    this.unlockedVehicles = save.unlockedVehicles;
    this.unlockedWeapons = save.unlockedWeapons ?? ['fists'];
    this.activeWeapon = this.unlockedWeapons.includes(this.activeWeapon)
      ? this.activeWeapon
      : this.unlockedWeapons[0];
    this.ammoByWeapon = { fists: 0, lathi: 0, pistol: 12, rifle: 30 };
    this.reloadTimer = 0;
    this.weaponCooldown = 0;
    this.hitMarkerTimer = 0;
    this.floatingPopups = [];
    this.empireIncomeTimer = 0;
    this.activeShowdownId = null;
    this.heistState = createInitialHeistState();
    this.streetCred = save.streetCred ?? 0;
    this.ownedTerritoryIds = save.ownedTerritoryIds ?? [];
    this.nitroLevel = save.nitroLevel ?? 1;
    this.armorLevel = save.armorLevel ?? 1;
    this.nitroEnergy = getNitroCapacity(this.nitroLevel);
    this.isNitroActive = false;
    this.actionVisuals.syncTerritoryColors(this.ownedTerritoryIds, true);
    this.farmPlots = save.farmPlots ?? createInitialFarmPlots();
    this.world.syncFarmVisuals(this.farmPlots);
    this.missionState = createInitialMissionState(save.completedMissionIds);
    this.customWaypoint = null;
    this.gameOverReason = null;
    this.externalModalOpen = false;
    this.cameraYaw = save.playerHeading;
    this.playerRig.group.visible = true;
    this.playerRig.group.position.set(this.player.x, 0, this.player.z);
    this.playerRig.group.rotation.y = this.player.heading;
    this.snapFollowCamera();
    this.setScreenMode('playing');
    const t = UI_STRINGS[this.settings.language];
    const distName = t.districtNames[getDistrictAt(this.player.x, this.player.z).id];
    this.showToast(distName);
    return true;
  }

  public saveCurrentProgress(): void {
    const activeInterior = getInteriorById(this.activeInteriorId);
    const saveX = activeInterior ? activeInterior.exitReturnX : this.player.x;
    const saveZ = activeInterior ? activeInterior.exitReturnZ : this.player.z;
    const saveHeading = activeInterior ? activeInterior.exitReturnHeading : this.player.heading;
    const data: SaveData = {
      version: 1,
      playerX: saveX,
      playerZ: saveZ,
      playerHeading: saveHeading,
      money: this.money,
      completedMissionIds: this.missionState.completedMissionIds,
      currentMissionId: this.missionState.activeMissionId,
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      unlockedVehicles: this.unlockedVehicles,
      unlockedWeapons: this.unlockedWeapons,
      streetCred: this.streetCred,
      ownedTerritoryIds: this.ownedTerritoryIds,
      nitroLevel: this.nitroLevel,
      armorLevel: this.armorLevel,
      farmPlots: this.farmPlots,
      savedAt: Date.now(),
    };
    writeSaveGame(data);
    this.showToast(UI_STRINGS[this.settings.language].savedToast);
  }

  public setScreenMode(mode: GameScreenMode): void {
    this.screenMode = mode;
    this.keysPressed.clear();
    this.isDraggingCamera = false;
    if (mode === 'playing') {
      document.body.dataset.state = 'playing';
    } else if (mode === 'paused' || mode === 'map') {
      document.body.dataset.state = 'paused';
    } else if (mode === 'gameover') {
      document.body.dataset.state = 'gameover';
    } else {
      document.body.dataset.state = 'title';
    }
    this.pushHudSnapshot(true);
  }

  public updateSettings(partial: Partial<GameSettings>): void {
    const prevRoom = this.settings.roomCode;
    const prevName = this.settings.playerName;
    this.settings = { ...this.settings, ...partial };
    saveSettings(this.settings);
    this.sound.updateSettings(this.settings);
    this.applyGraphicsSettings();
    this.applyAppearanceCustomization();
    if (
      (partial.roomCode !== undefined && partial.roomCode !== prevRoom) ||
      (partial.playerName !== undefined && partial.playerName !== prevName) ||
      partial.kurtaColor !== undefined ||
      partial.tharColor !== undefined ||
      partial.hasPagdi !== undefined
    ) {
      if (this.mpReconnectDebounce !== null) {
        window.clearTimeout(this.mpReconnectDebounce);
      }
      this.mpReconnectDebounce = window.setTimeout(() => {
        this.mpReconnectDebounce = null;
        this.connectMultiplayer();
      }, 380);
    }
    this.pushHudSnapshot(true);
  }

  public connectMultiplayer(): void {
    const activeVehicle = this.player.inVehicleId
      ? this.vehicles.find((v) => v.state.id === this.player.inVehicleId)?.state ?? null
      : null;
    this.mpClient.connect({
      room: sanitizeRoomCode(this.settings.roomCode || 'SOUTH-DELHI-1'),
      name: sanitizePlayerName(this.settings.playerName || 'Choudhary_HR26'),
      vehicleKind: activeVehicle?.spec.kind ?? 'suv_thar',
      vehicleColor: this.settings.tharColor,
      kurtaColor: this.settings.kurtaColor,
      hasPagdi: this.settings.hasPagdi,
      x: this.player.x,
      y: this.player.y,
      z: this.player.z,
      heading: this.player.heading,
    });
  }

  public joinRoom(roomCode: string): string {
    const code = sanitizeRoomCode(roomCode);
    this.settings = { ...this.settings, roomCode: code };
    saveSettings(this.settings);
    if (this.mpReconnectDebounce !== null) {
      window.clearTimeout(this.mpReconnectDebounce);
      this.mpReconnectDebounce = null;
    }
    this.connectMultiplayer();
    this.showToast(`Joining room ${code}...`);
    this.pushHudSnapshot(true);
    return code;
  }

  public createNewRoomCode(): string {
    const code = generateRoomCode();
    return this.joinRoom(code);
  }

  public getInviteUrl(): string {
    const code = sanitizeRoomCode(this.mpRoom || this.settings.roomCode);
    if (typeof window === 'undefined') return `?room=${code}`;
    return buildRoomInviteUrl(code, window.location.href);
  }

  public teleportToPeer(peerId: string): void {
    const peer = this.remotePeers.get(peerId);
    if (!peer) return;
    if (this.activeInteriorId) {
      this.activeInteriorId = null;
    }
    const targetX = peer.curX + 3.2;
    const targetZ = peer.curZ + 1.8;
    const targetY = getGroundHeightAt(targetX, targetZ);
    const activeVehicle = this.player.inVehicleId
      ? this.vehicles.find((v) => v.state.id === this.player.inVehicleId)
      : null;
    if (activeVehicle) {
      activeVehicle.state.x = targetX;
      activeVehicle.state.z = targetZ;
      activeVehicle.state.y = targetY;
      activeVehicle.state.speed = 0;
      activeVehicle.state.lateralVel = 0;
    }
    this.player.x = targetX;
    this.player.z = targetZ;
    this.player.y = targetY;
    this.player.vy = 0;
    this.player.grounded = true;
    this.screenMode = 'playing';
    document.body.dataset.state = 'playing';
    this.showToast(`Joined ${peer.state.name}!`);
    this.pushHudSnapshot(true);
  }

  public sendChatMessage(text: string): void {
    this.mpClient.sendChat(text);
  }

  public getChatHistory(): ChatMessage[] {
    return this.chatMessages;
  }

  private applyAppearanceCustomization(): void {
    this.playerRig.kurtaMat.color.set(this.settings.kurtaColor || '#f8fafc');
    this.playerRig.pagdiGroup.visible = Boolean(this.settings.hasPagdi);
    this.playerRig.hairGroup.visible = !this.settings.hasPagdi;
    const thar = this.vehicles.find((v) => v.state.id === 'v_hk_thar');
    if (thar) {
      thar.rig.bodyMat.color.set(this.settings.tharColor || '#18181b');
    }
  }

  public async loadCustomAvatarGlb(source: File | string): Promise<void> {
    const res = await loadAndNormalizeGlb(
      source,
      { width: 0.9, height: 1.85, length: 0.9 },
      !this.isSoftwareGl,
    );
    this.playerRig.customSlot.clear();
    this.playerRig.customSlot.add(res.group);
    this.playerRig.proceduralGroup.visible = false;
    if (res.mixer) this.customMixers.push(res.mixer);
    this.showToast('Custom 3D Avatar (.GLB) loaded!');
  }

  public async loadCustomSuvGlb(source: File | string): Promise<void> {
    const thar = this.vehicles.find((v) => v.state.id === 'v_hk_thar');
    if (!thar) return;
    const res = await loadAndNormalizeGlb(
      source,
      { width: 2.05, height: 1.88, length: 4.15 },
      !this.isSoftwareGl,
    );
    thar.rig.customSlot.clear();
    thar.rig.customSlot.add(res.group);
    thar.rig.proceduralChassis.visible = false;
    if (res.mixer) this.customMixers.push(res.mixer);
    this.showToast('Custom 3D Vehicle (.GLB) mounted onto Kala Sher 4x4!');
  }

  public resetCustomModels(): void {
    this.playerRig.customSlot.clear();
    this.playerRig.proceduralGroup.visible = true;
    const thar = this.vehicles.find((v) => v.state.id === 'v_hk_thar');
    if (thar) {
      thar.rig.customSlot.clear();
      thar.rig.proceduralChassis.visible = true;
    }
    this.customMixers = [];
  }

  private upsertRemotePeer(state: RemotePlayerState): void {
    let peer = this.remotePeers.get(state.id);
    if (!peer) {
      const pRig = buildPlayerRig(this.textures.contactShadow, {
        kurtaColor: state.kurtaColor,
        hasPagdi: state.hasPagdi,
        nameLabel: state.name,
      });
      pRig.group.position.set(state.x, state.y, state.z);
      this.scene.add(pRig.group);
      peer = {
        state,
        playerRig: pRig,
        vehicleRig: null,
        vehicleKind: null,
        curX: state.x,
        curY: state.y,
        curZ: state.z,
        curHeading: state.heading,
        walkPhase: 0,
        wheelSpin: 0,
      };
      this.remotePeers.set(state.id, peer);
    } else {
      peer.state = state;
      peer.playerRig.kurtaMat.color.set(state.kurtaColor || '#f8fafc');
      peer.playerRig.pagdiGroup.visible = state.hasPagdi;
      peer.playerRig.hairGroup.visible = !state.hasPagdi;
    }

    if (state.inVehicle && peer.vehicleKind !== state.vehicleKind) {
      if (peer.vehicleRig) {
        this.scene.remove(peer.vehicleRig.group);
      }
      const spec = VEHICLE_CATALOG[state.vehicleKind] ?? VEHICLE_CATALOG.suv_thar;
      const vRig = buildVehicleRig(spec, this.textures.contactShadow, state.vehicleColor, state.name);
      this.scene.add(vRig.group);
      peer.vehicleRig = vRig;
      peer.vehicleKind = state.vehicleKind;
    } else if (state.inVehicle && peer.vehicleRig) {
      peer.vehicleRig.bodyMat.color.set(state.vehicleColor || '#18181b');
    }
  }

  private removeRemotePeer(playerId: string): void {
    const peer = this.remotePeers.get(playerId);
    if (!peer) return;
    this.scene.remove(peer.playerRig.group);
    if (peer.vehicleRig) {
      this.scene.remove(peer.vehicleRig.group);
    }
    this.remotePeers.delete(playerId);
  }

  private stepRemotePeers(dt: number, isNightOrRain: boolean): void {
    const damp = 1 - Math.exp(-14 * dt);
    for (const peer of this.remotePeers.values()) {
      const s = peer.state;
      peer.curX += (s.x - peer.curX) * damp;
      peer.curY += (s.y - peer.curY) * damp;
      peer.curZ += (s.z - peer.curZ) * damp;

      let diff = s.heading - peer.curHeading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      peer.curHeading += diff * damp;

      const distToLocal = Math.hypot(peer.curX - this.player.x, peer.curZ - this.player.z);
      if (s.inVehicle && peer.vehicleRig) {
        peer.playerRig.group.visible = false;
        peer.vehicleRig.group.visible = distToLocal > 0.9;
        peer.vehicleRig.group.position.set(peer.curX, peer.curY, peer.curZ);
        peer.vehicleRig.group.rotation.y = peer.curHeading;
        peer.wheelSpin += s.speed * 2.2 * dt;
        for (const w of peer.vehicleRig.wheels) {
          w.rotation.x = -peer.wheelSpin;
        }
        for (const p of peer.vehicleRig.frontSteerPivots) {
          p.rotation.y = s.steerAngle;
        }
        peer.vehicleRig.headlights.emissiveIntensity = isNightOrRain ? 2.2 : 0.7;
        peer.vehicleRig.taillights.emissiveIntensity = s.isBraking ? 2.4 : 0.65;
      } else {
        if (peer.vehicleRig) peer.vehicleRig.group.visible = false;
        // Show nearby friends clearly while avoiding exact z-fighting at 0m spawn overlap
        peer.playerRig.group.visible = distToLocal > 0.55 || Math.abs(s.speed) > 0.15;
        if (peer.playerRig.nameSprite) {
          peer.playerRig.nameSprite.visible = distToLocal > 1.0 && distToLocal < 85;
        }
        peer.playerRig.group.position.set(peer.curX, peer.curY, peer.curZ);
        peer.playerRig.group.rotation.y = peer.curHeading;
        peer.walkPhase += Math.abs(s.speed) * 1.45 * dt;
        const stride = Math.sin(peer.walkPhase) * Math.min(1, Math.abs(s.speed) / 5.5);
        peer.playerRig.leftLeg.rotation.x = stride * 0.65;
        peer.playerRig.rightLeg.rotation.x = -stride * 0.65;
        peer.playerRig.leftArm.rotation.x = -stride * 0.55;
        peer.playerRig.rightArm.rotation.x = stride * 0.55;
      }
    }
  }

  public getSettings(): GameSettings {
    return { ...this.settings };
  }

  public toggleMute(): boolean {
    const next = !this.sound.isMuted();
    this.sound.setMuted(next);
    return next;
  }

  public setCustomWaypoint(pt: Vec2 | null): void {
    this.customWaypoint = pt;
    this.gpsRecalcTimer = 0;
    if (pt) {
      const t = UI_STRINGS[this.settings.language];
      const distName = t.districtNames[getDistrictAt(pt.x, pt.z).id];
      this.showToast(`${t.gpsTarget}: ${distName}`);
    }
    this.pushHudSnapshot(true);
  }

  public enterInterior(id: InteriorId): void {
    const def = getInteriorById(id);
    if (!def) return;
    this.isRidingHorse = false;
    this.player.inVehicleId = null;
    this.activeInteriorId = id;
    this.world.root.visible = false;
    this.interiors.setActiveInterior(id);
    this.setOutdoorDynamicVisibility(false);
    this.player.x = def.spawnX;
    this.player.y = 0;
    this.player.z = def.spawnZ;
    this.player.vy = 0;
    this.player.speed = 0;
    this.player.heading = def.spawnHeading;
    this.cameraYaw = def.spawnHeading;
    this.cameraPitch = 0.08;
    this.playerRig.group.visible = true;
    this.playerRig.group.position.set(def.spawnX, 0, def.spawnZ);
    this.playerRig.group.rotation.y = def.spawnHeading;
    this.snapFollowCamera();
    this.setScreenMode('playing');
    const title =
      this.settings.language === 'en'
        ? def.nameEn
        : this.settings.language === 'hi'
          ? def.nameHi
          : def.nameHr;
    this.showToast(title);
    this.sound.playMissionPing(false);
    this.pushHudSnapshot(true);
  }

  public exitInterior(): void {
    const def = getInteriorById(this.activeInteriorId);
    this.activeInteriorId = null;
    this.interiors.setActiveInterior(null);
    this.world.root.visible = true;
    this.setOutdoorDynamicVisibility(true);
    if (def) {
      this.player.x = def.exitReturnX;
      this.player.y = 0;
      this.player.z = def.exitReturnZ;
      this.player.vy = 0;
      this.player.heading = def.exitReturnHeading;
      this.cameraYaw = def.exitReturnHeading;
      this.cameraPitch = 0.26;
      this.playerRig.group.position.set(def.exitReturnX, 0, def.exitReturnZ);
      this.playerRig.group.rotation.y = def.exitReturnHeading;
      this.snapFollowCamera();
      const msg =
        this.settings.language === 'en'
          ? def.stations[0].toastEn
          : this.settings.language === 'hi'
            ? def.stations[0].toastHi
            : def.stations[0].toastHr;
      this.showToast(msg);
    }
    this.pushHudSnapshot(true);
  }

  private setOutdoorDynamicVisibility(visible: boolean): void {
    for (const v of this.vehicles) v.rig.group.visible = visible;
    for (const t of this.traffic) t.rig.group.visible = visible;
    for (const n of this.npcs) n.rig.group.visible = visible;
    if (this.horseGroup) this.horseGroup.visible = visible;
    for (const p of this.policeUnits) p.rig.group.visible = visible && Boolean(p.state.sirenOn);
    for (const peer of this.remotePeers.values()) {
      peer.playerRig.group.visible = visible && !peer.state.inVehicle;
      if (peer.vehicleRig) peer.vehicleRig.group.visible = visible && peer.state.inVehicle;
    }
  }

  public fastTravelToLandmark(spotId: string): void {
    if (this.activeInteriorId) this.exitInterior();
    const spot = INTERACTIVE_SPOTS.find((s) => s.id === spotId);
    if (!spot) return;
    this.isRidingHorse = false;
    this.playerRig.group.visible = !this.player.inVehicleId;
    const zOffset =
      spot.kind === 'rail_museum' ? 14 : spot.kind === 'lotus_temple' ? 30 : spot.kind === 'akshardham' ? 42 : 10;
    if (this.player.inVehicleId) {
      const v = this.vehicles.find((item) => item.state.id === this.player.inVehicleId);
      if (v) {
        v.state.x = spot.x;
        v.state.z = spot.z + zOffset;
        v.state.heading = 0;
        v.state.speed = 0;
      }
    }
    this.player.x = spot.x;
    this.player.z = spot.z + zOffset;
    this.player.heading = 0;
    this.cameraYaw = 0;
    this.cameraPitch = 0.24;
    this.playerRig.group.position.set(this.player.x, 0, this.player.z);
    this.playerRig.group.rotation.y = 0;
    this.snapFollowCamera();
    this.setScreenMode('playing');
    const lbl =
      this.settings.language === 'en' ? spot.nameEn : this.settings.language === 'hi' ? spot.nameHi : spot.nameHr;
    this.showToast(lbl);
    this.pushHudSnapshot(true);
  }

  public fastTravelToDistrict(districtId: DistrictId): void {
    if (this.activeInteriorId) this.exitInterior();
    const d = DISTRICTS.find((item) => item.id === districtId);
    if (!d) return;
    // Place player safely on a clear road near district center across all 12 Delhi NCR zones
    const safeSpots: Record<DistrictId, { x: number; z: number; yaw?: number }> = {
      hauz_khas: { x: 0, z: 28, yaw: 0 },
      greater_kailash: { x: 244.5, z: -140, yaw: 0 },
      saket: { x: 204.5, z: 160, yaw: 0 },
      mehrauli: { x: -200, z: 160, yaw: 0 },
      vasant_kunj: { x: -235.5, z: -150, yaw: 0 },
      lutyens: { x: 5.5, z: -340, yaw: 0 },
      connaught_place: { x: -40, z: -495.5, yaw: -Math.PI / 2 },
      old_delhi: { x: 150, z: -580, yaw: -Math.PI / 2 },
      gurgaon: { x: -515.5, z: 220, yaw: 0 },
      noida: { x: 524.5, z: -100, yaw: 0 },
      ghaziabad: { x: 524.5, z: -500, yaw: 0 },
      faridabad: { x: 200, z: 535.5, yaw: Math.PI },
    };
    const spot = safeSpots[districtId];
    const yaw = spot.yaw ?? 0;
    if (this.player.inVehicleId) {
      const v = this.vehicles.find((item) => item.state.id === this.player.inVehicleId);
      if (v) {
        v.state.x = spot.x;
        v.state.z = spot.z;
        v.state.heading = yaw;
        v.state.speed = 0;
      }
    }
    this.player.x = spot.x;
    this.player.z = spot.z;
    this.player.heading = yaw;
    this.cameraYaw = yaw;
    this.playerRig.group.position.set(spot.x, 0, spot.z);
    this.playerRig.group.rotation.y = yaw;
    this.snapFollowCamera();
    this.setScreenMode('playing');
    this.showToast(UI_STRINGS[this.settings.language].districtNames[d.id]);
  }

  public goToHaweliAndKhet(): void {
    if (this.activeInteriorId) this.exitInterior();
    const spot = { x: -96, z: 58 };
    if (this.player.inVehicleId) {
      const v = this.vehicles.find((item) => item.state.id === this.player.inVehicleId);
      if (v) {
        v.state.x = spot.x;
        v.state.z = spot.z;
        v.state.heading = Math.PI;
        v.state.speed = 0;
      }
    }
    this.player.x = spot.x;
    this.player.z = spot.z;
    this.player.heading = Math.PI;
    this.cameraYaw = Math.PI;
    this.cameraPitch = 0.25;
    this.playerRig.group.position.set(this.player.x, 0, this.player.z);
    this.playerRig.group.rotation.y = this.player.heading;
    this.snapFollowCamera();
    this.setScreenMode('playing');
    this.showToast(UI_STRINGS[this.settings.language].haweliName);
  }

  public toggleSelectedCrop(): void {
    this.selectedCrop = this.selectedCrop === 'wheat' ? 'corn' : 'wheat';
    const t = UI_STRINGS[this.settings.language];
    const label = this.selectedCrop === 'wheat' ? t.cropWheat : t.cropCorn;
    this.showToast(t.seedSwitchHint(label));
    this.pushHudSnapshot(true);
  }

  public retryCurrentMission(): void {
    const prevReason = this.gameOverReason;
    this.exitActiveInteriorSilently();
    this.actionVisuals.clearAll();
    this.clearPoliceUnits();
    this.activeShowdownId = null;
    if (this.heistState.phase === 'cracking' || this.heistState.phase === 'escape') {
      this.heistState = createInitialHeistState();
      this.customWaypoint = null;
    }
    this.actionVisuals.syncTerritoryColors(this.ownedTerritoryIds, this.heistState.phase === 'ready');
    this.player.health = 100;
    this.player.stamina = 100;
    this.player.vy = 0;
    this.player.speed = 0;
    this.player.inVehicleId = null;
    this.isRidingHorse = false;
    this.horseSpeed = 0;
    this.reloadTimer = 0;
    this.weaponCooldown = 0;
    this.hitMarkerTimer = 0;
    this.floatingPopups = [];
    this.toastMessage = null;
    this.toastTimer = 0;
    this.nitroEnergy = getNitroCapacity(this.nitroLevel);
    this.isNitroActive = false;
    this.ammoByWeapon = { fists: 0, lathi: 0, pistol: 12, rifle: 30 };
    this.playerRig.group.visible = true;
    this.playerRig.group.position.set(this.player.x, 0, this.player.z);
    this.gameOverReason = null;
    this.externalModalOpen = false;
    if (prevReason === 'wasted' || prevReason === 'busted') {
      this.player.x = INITIAL_SAVE_DATA.playerX;
      this.player.z = INITIAL_SAVE_DATA.playerZ;
      this.player.heading = 0;
      this.cameraYaw = 0;
      this.playerRig.group.position.set(this.player.x, 0, this.player.z);
    }
    this.snapFollowCamera();
    if (this.missionState.status === 'failed' || this.missionState.activeMissionId) {
      const activeId = this.missionState.activeMissionId ?? 1;
      const completed = this.missionState.completedMissionIds;
      this.missionState = createInitialMissionState(completed);
      const mission = getActiveMissionDef(this.missionState);
      if (mission) {
        this.missionState.activeMissionId = activeId;
        this.missionState.timerRemaining = mission.timeLimitSec;
        this.missionState.objectiveIndex = 0;
        this.missionState.status = 'active';
        if (mission.wantedOnStart) {
          this.wantedLevel = mission.wantedOnStart;
          this.activatePolicePursuit();
        }
      }
    }
    this.setScreenMode('playing');
  }

  public cycleTimeOfDay(): void {
    this.timeOfDay = (this.timeOfDay + 4) % 24;
    const t = UI_STRINGS[this.settings.language];
    const label =
      this.timeOfDay >= 6 && this.timeOfDay < 11
        ? t.timeMorning
        : this.timeOfDay >= 11 && this.timeOfDay < 16.5
          ? t.timeAfternoon
          : this.timeOfDay >= 16.5 && this.timeOfDay < 19.5
            ? t.timeGolden
            : t.timeNight;
    this.showToast(`${label} (${Math.floor(this.timeOfDay)}:00)`);
    this.pushHudSnapshot(true);
  }

  public toggleWeather(): void {
    this.weather = this.weather === 'clear' ? 'rain' : 'clear';
    const t = UI_STRINGS[this.settings.language];
    this.showToast(this.weather === 'rain' ? t.rainStartedToast : t.clearSkiesToast);
    this.pushHudSnapshot(true);
  }

  public triggerHorn(): void {
    this.sound.unlock();
    this.sound.playHorn();
    this.mpClient.sendHorn();
    // Nearby pedestrians startle
    for (const npc of this.npcs) {
      const d = Math.hypot(npc.x - this.player.x, npc.z - this.player.z);
      if (d < 16) {
        npc.panicTimer = 2.0;
        npc.heading = Math.atan2(-(npc.x - this.player.x), -(npc.z - this.player.z));
      }
    }
  }

  public spawnOrRepairSuv(): void {
    const thar = this.vehicles.find((v) => v.state.id === 'v_hk_thar');
    if (thar) {
      thar.state.x = this.player.x + 3.2;
      thar.state.z = this.player.z - 2.5;
      thar.state.speed = 0;
      thar.state.health = 100;
      this.showToast(UI_STRINGS[this.settings.language].suvDeliveredToast);
    }
  }

  public spawnVehicleByKind(kind: VehicleKind): void {
    const spec = VEHICLE_CATALOG[kind];
    if (!spec) return;

    // Exit current vehicle cleanly if already driving
    if (this.player.inVehicleId) {
      const prev = this.vehicles.find((v) => v.state.id === this.player.inVehicleId);
      if (prev) prev.state.isPlayerDriven = false;
    }

    const fwdX = -Math.sin(this.player.heading);
    const fwdZ = -Math.cos(this.player.heading);
    const spawnX = this.player.x + fwdX * 1.2;
    const spawnZ = this.player.z + fwdZ * 1.2;

    let entry = this.vehicles.find((v) => v.state.spec.kind === kind && v.state.id.startsWith('fleet_'));
    if (!entry) {
      const state: VehicleRuntime = {
        id: `fleet_${kind}`,
        spec,
        x: spawnX,
        y: 0,
        z: spawnZ,
        heading: this.player.heading,
        speed: 0,
        lateralVel: 0,
        steerAngle: 0,
        wheelSpin: 0,
        pitch: 0,
        roll: 0,
        health: 100,
        isPlayerDriven: true,
        colorOverride: kind === 'suv_thar' ? this.settings.tharColor : spec.primaryColor,
      };
      const rig = buildVehicleRig(spec, this.textures.contactShadow, state.colorOverride);
      rig.group.position.set(spawnX, 0, spawnZ);
      rig.group.rotation.y = this.player.heading;
      this.scene.add(rig.group);
      this.attachRealVehicleGlb(kind, rig, state.colorOverride);
      entry = { state, rig };
      this.vehicles.push(entry);
    } else {
      entry.state.x = spawnX;
      entry.state.z = spawnZ;
      entry.state.heading = this.player.heading;
      entry.state.speed = 0;
      entry.state.health = 100;
      entry.state.isPlayerDriven = true;
    }

    this.player.inVehicleId = entry.state.id;
    this.player.x = spawnX;
    this.player.z = spawnZ;
    this.playerRig.group.visible = false;
    if (!this.unlockedVehicles.includes(kind)) {
      this.unlockedVehicles.push(kind);
    }
    this.snapFollowCamera();
    this.showToast(UI_STRINGS[this.settings.language].enteredVehicleToast(spec.displayName));
    this.pushHudSnapshot(true);
  }

  private toggleVehicleEntry(): void {
    if (this.player.inVehicleId) {
      const active = this.vehicles.find((v) => v.state.id === this.player.inVehicleId);
      if (active) {
        active.state.isPlayerDriven = false;
        const exitX = active.state.x - Math.cos(active.state.heading) * (active.state.spec.width * 0.8 + 0.9);
        const exitZ = active.state.z + Math.sin(active.state.heading) * (active.state.spec.width * 0.8 + 0.9);
        const safe = resolveCircleAABB(exitX, exitZ, 0.5, STATIC_COLLIDERS);
        this.player.x = safe.x;
        this.player.z = safe.z;
        this.player.y = 0;
        this.player.heading = active.state.heading;
      }
      this.player.inVehicleId = null;
      this.playerRig.group.visible = true;
      this.pushHudSnapshot(true);
      return;
    }

    // Find closest vehicle within 4.5m
    let best: { state: VehicleRuntime; rig: VehicleRig } | null = null;
    let bestDist = 4.6;
    for (const v of this.vehicles) {
      const d = Math.hypot(v.state.x - this.player.x, v.state.z - this.player.z);
      if (d < bestDist) {
        bestDist = d;
        best = v;
      }
    }

    if (best) {
      this.player.inVehicleId = best.state.id;
      best.state.isPlayerDriven = true;
      this.playerRig.group.visible = false;
      if (!this.unlockedVehicles.includes(best.state.spec.kind)) {
        this.unlockedVehicles.push(best.state.spec.kind);
      }
      this.showToast(
        UI_STRINGS[this.settings.language].enteredVehicleToast(best.state.spec.displayName),
      );
      this.pushHudSnapshot(true);
    }
  }

  private handleInteract(): void {
    const t = UI_STRINGS[this.settings.language];

    // -1. Inside a Walk-In Interior Room (Exit, Rest, Hookah, Tijori Safe, Wardrobe, Food, DJ, ATM)
    if (this.activeInteriorId) {
      const st = findNearestInteriorStation(this.activeInteriorId, this.player.x, this.player.z);
      if (!st) return;
      if (st.kind === 'exit') {
        this.exitInterior();
        return;
      }
      if (st.kind === 'wardrobe') {
        this.onToggleGarage?.();
        this.showToast(
          this.settings.language === 'en' ? st.toastEn : this.settings.language === 'hi' ? st.toastHi : st.toastHr,
        );
        return;
      }
      if (st.kind === 'jukebox') {
        this.cafePartyMode = !this.cafePartyMode;
        this.interiors.setCafePartyMode(this.cafePartyMode);
        this.sound.playHorn();
        this.showToast(
          this.settings.language === 'en' ? st.toastEn : this.settings.language === 'hi' ? st.toastHi : st.toastHr,
        );
        this.pushHudSnapshot(true);
        return;
      }
      if (st.kind === 'safe') {
        if (this.elapsed - this.safeClaimedAt < 45) {
          this.showToast(
            this.settings.language === 'en'
              ? 'Tijori rent already collected! Check back shortly.'
              : 'तिजोरी का किराया पहले ही निकाल लिया! थोड़ी देर बाद आना।',
          );
          return;
        }
        this.safeClaimedAt = this.elapsed;
        this.money += st.reward ?? 500;
        this.sound.playMissionPing(true);
        this.showToast(
          this.settings.language === 'en' ? st.toastEn : this.settings.language === 'hi' ? st.toastHi : st.toastHr,
        );
        this.pushHudSnapshot(true);
        return;
      }
      if (st.kind === 'atm') {
        if (this.elapsed - this.atmClaimedAt < 45) {
          this.showToast(
            this.settings.language === 'en'
              ? 'ATM bonus already withdrawn! Try again shortly.'
              : 'ATM से बोनस पहले ही निकाल लिया! थोड़ी देर बाद आना।',
          );
          return;
        }
        this.atmClaimedAt = this.elapsed;
        this.money += st.reward ?? 300;
        this.sound.playMissionPing(true);
        this.showToast(
          this.settings.language === 'en' ? st.toastEn : this.settings.language === 'hi' ? st.toastHi : st.toastHr,
        );
        this.pushHudSnapshot(true);
        return;
      }
      if (st.cost && this.money < st.cost) {
        this.showToast(t.notEnoughCashToast);
        return;
      }
      if (st.cost) this.money -= st.cost;
      if (st.healthRestore) this.player.health = Math.min(100, this.player.health + st.healthRestore);
      if (st.staminaRestore) this.player.stamina = Math.min(100, this.player.stamina + st.staminaRestore);
      if (st.kind === 'rest') {
        this.saveCurrentProgress();
        this.sound.playMissionPing(true);
      } else if (st.kind === 'hookah') {
        this.sound.playHookahBubble();
      } else if (st.kind === 'food') {
        this.sound.playFoodEat();
      }
      this.showToast(
        this.settings.language === 'en' ? st.toastEn : this.settings.language === 'hi' ? st.toastHi : st.toastHr,
      );
      this.pushHudSnapshot(true);
      return;
    }

    // 0. If riding Ghodi (horse), E dismounts safely
    if (this.isRidingHorse) {
      this.isRidingHorse = false;
      this.player.x = this.horseX + Math.cos(this.horseHeading) * 1.9;
      this.player.z = this.horseZ - Math.sin(this.horseHeading) * 1.9;
      this.player.y = 0;
      this.player.vy = 0;
      this.playerRig.group.visible = true;
      this.horseSpeed = 0;
      this.showToast(
        this.settings.language === 'en'
          ? 'Dismounted Ghodi'
          : 'घोड़ी से उतर गए भाई!',
      );
      this.pushHudSnapshot(true);
      return;
    }

    // 0A. Enter Walk-In Building Interior (Haweli, Summer House Cafe, Delhi 24x7 Mart)
    if (!this.player.inVehicleId) {
      const entry = findNearestInteriorEntry(this.player.x, this.player.z);
      if (entry) {
        this.enterInterior(entry.id);
        return;
      }
    }

    // 0B. Mount Rideable Ghodi near Haweli / anywhere she's parked
    if (!this.player.inVehicleId && Math.hypot(this.player.x - this.horseX, this.player.z - this.horseZ) < 4.5) {
      this.isRidingHorse = true;
      this.player.x = this.horseX;
      this.player.z = this.horseZ;
      this.playerRig.group.visible = false;
      this.sound.playHorseNeigh();
      this.showToast(
        this.settings.language === 'en'
          ? 'Mounted Haweli Ghodi! Hold Shift to gallop, Space to jump!'
          : 'वाह! हवेली की घोड़ी पे सवार हो गए! Shift दबा के सरपट दौड़ा!',
      );
      this.pushHudSnapshot(true);
      return;
    }

    // 0C. Check CP Central Bank Vault Heist or Territory Showdown start
    const distHeist = Math.hypot(this.player.x - CP_VAULT_HEIST.x, this.player.z - CP_VAULT_HEIST.z);
    if (distHeist < CP_VAULT_HEIST.radius && this.heistState.phase === 'ready') {
      this.startBankHeist();
      return;
    }
    if (!this.player.inVehicleId && !this.isRidingHorse) {
      for (const terr of TERRITORIES) {
        if (this.ownedTerritoryIds.includes(terr.id)) continue;
        if (Math.hypot(this.player.x - terr.x, this.player.z - terr.z) < 9.5) {
          this.startTerritoryShowdown(terr.id);
          return;
        }
      }
    }

    // 1. Check all Interactive Delhi NCR Spots (Hookah, Food Stalls, Petrol Station, India Gate, Rail Museum, Lotus, Akshardham, Airport, Daangar)
    const activeVehForSpot = this.player.inVehicleId
      ? this.vehicles.find((v) => v.state.id === this.player.inVehicleId) ?? null
      : null;
    const spot = findNearestInteractiveSpot(this.player.x, this.player.z);
    if (spot && (!activeVehForSpot || spot.kind === 'petrol')) {
      if (spot.cost && this.money < spot.cost) {
        this.showToast(t.notEnoughCashToast);
        return;
      }
      if (spot.cost) this.money -= spot.cost;
      if (spot.reward) this.money += spot.reward;
      if (spot.healthRestore) this.player.health = Math.min(100, this.player.health + spot.healthRestore);
      if (spot.staminaRestore) this.player.stamina = Math.min(100, this.player.stamina + spot.staminaRestore);
      if (spot.kind === 'petrol' && activeVehForSpot) {
        activeVehForSpot.state.health = 100;
      }
      if (spot.clearWanted && this.wantedLevel > 0) {
        this.wantedLevel = 0;
        this.policeUnits.forEach((p) => {
          p.state.sirenOn = false;
          p.rig.group.visible = false;
        });
      }

      if (spot.kind === 'hookah') {
        this.sound.playHookahBubble();
        this.world.triggerHookahSmoke(spot.x, 1.35, spot.z);
        this.world.triggerHookahSmoke(this.player.x, 1.75, this.player.z);
      } else if (spot.kind === 'rail_museum') {
        this.sound.playTrainWhistle();
        this.world.triggerTrainSteam();
      } else if (spot.kind === 'daangar') {
        this.sound.playCowMoo();
      } else if (spot.kind === 'lotus_temple' || spot.kind === 'akshardham') {
        this.sound.playTempleBell();
      } else if (spot.kind === 'food') {
        this.sound.playFoodEat();
      } else {
        this.sound.playMissionPing(true);
      }

      const msg =
        this.settings.language === 'en'
          ? spot.toastEn
          : this.settings.language === 'hi'
            ? spot.toastHi
            : spot.toastHr;
      this.showToast(msg);
      this.pushHudSnapshot(true);
      return;
    }

    // 1B. Check legacy Chai & Momos vendor in Hauz Khas
    const distChai = Math.hypot(this.player.x - -13, this.player.z - 45);
    if (distChai < 8 && !this.player.inVehicleId) {
      this.sound.playFoodEat();
      if (this.player.health < 100) {
        this.player.health = 100;
        this.money = Math.max(0, this.money - 50);
        this.showToast(t.chaiHealedToast);
      } else {
        this.showToast(t.chaiChatToast);
      }
      this.pushHudSnapshot(true);
      return;
    }

    // 2. Check if inside Jat Ki Haweli Safehouse Ring (Heal + Save)
    const distHaweli = Math.hypot(
      this.player.x - HAWELI_SAFEHOUSE.x,
      this.player.z - HAWELI_SAFEHOUSE.z,
    );
    if (distHaweli < HAWELI_SAFEHOUSE.radius && !this.player.inVehicleId) {
      this.player.health = 100;
      this.player.stamina = 100;
      this.saveCurrentProgress();
      this.sound.playMissionPing(true);
      this.showToast(t.haweliRestToast);
      this.pushHudSnapshot(true);
      return;
    }

    // 3. Check Khet Farm Plots behind Haweli (Plant / Water / Harvest)
    if (!this.player.inVehicleId) {
      const hit = findNearestFarmPlot(this.farmPlots, this.player.x, this.player.z, 5.2);
      if (hit) {
        const res = interactWithFarmPlot(hit.plot, this.selectedCrop, this.money);
        if (!res.ok && res.action === 'plant') {
          this.showToast(t.notEnoughCashToast);
          return;
        }
        if (res.ok) {
          this.money += res.moneyDelta;
          this.world.syncFarmVisuals(this.farmPlots);
          const cropLabel = res.cropUsed === 'corn' ? t.cropCorn : t.cropWheat;
          if (res.action === 'plant') {
            this.showToast(t.plantedToast(cropLabel));
          } else if (res.action === 'water') {
            this.showToast(t.wateredToast);
          } else if (res.action === 'harvest') {
            this.sound.playMissionPing(true);
            this.showToast(t.harvestedToast(cropLabel, res.moneyDelta));
          }
          this.pushHudSnapshot(true);
          return;
        }
      }
    }

    // 4. Otherwise if inside vehicle honk, else enter nearby vehicle
    if (this.player.inVehicleId) {
      this.triggerHorn();
    } else {
      this.toggleVehicleEntry();
    }
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastTimer = 4.0;
  }

  private activatePolicePursuit(): void {
    this.policeUnits.forEach((p, idx) => {
      const ang = (idx / this.policeUnits.length) * Math.PI * 2;
      p.state.x = THREE.MathUtils.clamp(this.player.x + Math.cos(ang) * 58, -360, 360);
      p.state.z = THREE.MathUtils.clamp(this.player.z + Math.sin(ang) * 58, -360, 360);
      p.state.speed = 12;
      p.state.sirenOn = true;
      p.rig.group.visible = true;
    });
  }

  private readInput(): InputControls {
    if (this.externalModalOpen) {
      this.jumpJustPressed = false;
      return {
        forward: 0,
        right: 0,
        sprint: false,
        jumpOrHandbrake: false,
        jumpJustPressed: false,
      };
    }
    const w = this.keysPressed.has('KeyW') || this.keysPressed.has('ArrowUp');
    const s = this.keysPressed.has('KeyS') || this.keysPressed.has('ArrowDown');
    const a = this.keysPressed.has('KeyA') || this.keysPressed.has('ArrowLeft');
    const d = this.keysPressed.has('KeyD') || this.keysPressed.has('ArrowRight');
    const shift = this.keysPressed.has('ShiftLeft') || this.keysPressed.has('ShiftRight');
    const space = this.keysPressed.has('Space');

    const kbFwd = (w ? 1 : 0) - (s ? 1 : 0);
    const kbRight = (d ? 1 : 0) - (a ? 1 : 0);

    const controls: InputControls = {
      forward: THREE.MathUtils.clamp(kbFwd + this.touchMoveY, -1, 1),
      right: THREE.MathUtils.clamp(kbRight + this.touchMoveX, -1, 1),
      sprint: shift || this.touchSprint,
      jumpOrHandbrake: space || this.touchHandbrake,
      jumpJustPressed: this.jumpJustPressed,
    };
    this.jumpJustPressed = false;
    return controls;
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const rawDt = Math.min(Math.max((now - this.lastTimestamp) / 1000, 0.001), 0.05);
    this.lastTimestamp = now;
    // Gentle EMA filter removes frame-interval jitter so camera & driving feel silky smooth
    this.smoothedDt = this.smoothedDt * 0.65 + rawDt * 0.35;
    const dt = this.smoothedDt;
    this.elapsed += dt;
    this.frameCounter++;

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastMessage = null;
    }

    if (this.screenMode === 'title') {
      // Smooth real-time South Delhi camera tour over Hauz Khas Fort, Lake & Village
      const tourAngle = this.elapsed * 0.14;
      this.camera.position.set(
        Math.sin(tourAngle) * 58,
        24 + Math.sin(this.elapsed * 0.3) * 3,
        -12 + Math.cos(tourAngle) * 58,
      );
      this.camera.lookAt(-6, 5, -52);
      const titleNightOrRain =
        this.weather === 'rain' || this.timeOfDay < 6.2 || this.timeOfDay > 17.8;
      this.world.updateEnvironment(this.timeOfDay, this.weather, 0, -25, dt, this.elapsed);
      this.world.updateWorldAnimations(dt);
      for (const v of this.vehicles) {
        this.syncVehicleRig(v.state, v.rig, titleNightOrRain);
      }
      this.stepTraffic(dt, titleNightOrRain);
      this.stepNpcs(dt);
      this.sound.updateLoop({
        active: false,
        inVehicle: false,
        speedKmh: 0,
        isRaining: this.weather === 'rain',
        wantedLevel: 0,
        timeSec: this.elapsed,
      });
    } else if (this.screenMode === 'playing') {
      this.stepGameplay(dt);
    } else {
      // Paused / Map / GameOver
      this.sound.updateLoop({
        active: false,
        inVehicle: false,
        speedKmh: 0,
        isRaining: false,
        wantedLevel: 0,
        timeSec: this.elapsed,
      });
    }

    // Refresh shadow map smartly: every 2nd frame while moving/active or when sun target shifts > 0.6m
    if (this.renderer.shadowMap.enabled && !this.renderer.shadowMap.autoUpdate) {
      const movedShadow =
        Math.abs(this.player.x - this.lastShadowX) > 0.6 ||
        Math.abs(this.player.z - this.lastShadowZ) > 0.6;
      if (this.frameCounter <= 4 || (movedShadow && (this.frameCounter & 1) === 0) || (this.frameCounter % 4 === 0)) {
        this.renderer.shadowMap.needsUpdate = true;
        this.lastShadowX = this.player.x;
        this.lastShadowZ = this.player.z;
      }
    }

    const isNightOrRainNow =
      this.weather === 'rain' || this.timeOfDay < 6.2 || this.timeOfDay > 17.8;
    // Bypass EffectComposer completely in daylight & on medium/low (massive FPS boost!)
    if (this.composer && !this.isSoftwareGl && isNightOrRainNow && this.settings.graphics === 'high') {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 4);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 24);
      }
    };
    this.frameId = window.setTimeout(poll, 4);
  }

  private stepGameplay(dt: number): void {
    if (this.settings.autoDayNight) {
      this.timeOfDay = (this.timeOfDay + dt * 0.035) % 24;
    }

    const input = this.readInput();
    const activeVehicle = this.player.inVehicleId
      ? this.vehicles.find((v) => v.state.id === this.player.inVehicleId) ?? null
      : null;

    let speedKmh = 0;

    if (activeVehicle) {
      // Vehicle Nitro Boost (Shift) & Handbrake Drift Smoke (Space)
      const cap = getNitroCapacity(this.nitroLevel);
      const wantsNitro = input.sprint && input.forward > 0.1 && this.nitroEnergy > 4;
      this.isNitroActive = wantsNitro;
      if (wantsNitro) {
        this.nitroEnergy = Math.max(0, this.nitroEnergy - 32 * dt);
      } else {
        this.nitroEnergy = Math.min(cap, this.nitroEnergy + 13 * dt);
      }
      const boostMul = wantsNitro ? getNitroSpeedBonus(this.nitroLevel) : 1;
      const origMax = activeVehicle.state.spec.maxSpeed;
      const origAccel = activeVehicle.state.spec.accel;
      if (wantsNitro) {
        activeVehicle.state.spec = {
          ...activeVehicle.state.spec,
          maxSpeed: origMax * boostMul,
          accel: origAccel * 1.65,
        };
      }
      const res = stepVehiclePhysics(
        activeVehicle.state,
        input,
        dt,
        STATIC_COLLIDERS,
        this.weather === 'rain',
      );
      if (wantsNitro) {
        activeVehicle.state.spec = { ...activeVehicle.state.spec, maxSpeed: origMax, accel: origAccel };
        const backX = activeVehicle.state.x + Math.sin(activeVehicle.state.heading) * (activeVehicle.state.spec.length * 0.55);
        const backZ = activeVehicle.state.z + Math.cos(activeVehicle.state.heading) * (activeVehicle.state.spec.length * 0.55);
        if (Math.random() < 0.7) {
          this.actionVisuals.spawnBurst(backX, 0.55, backZ, 0x38bdf8, 1, 1.4, 0.24, 1.8);
          this.actionVisuals.spawnBurst(backX, 0.55, backZ, 0xf97316, 1, 1.1, 0.18, 1.2);
        }
      }
      if (input.jumpOrHandbrake && Math.abs(activeVehicle.state.speed) > 6 && Math.random() < 0.65) {
        const backX = activeVehicle.state.x + Math.sin(activeVehicle.state.heading) * (activeVehicle.state.spec.length * 0.45);
        const backZ = activeVehicle.state.z + Math.cos(activeVehicle.state.heading) * (activeVehicle.state.spec.length * 0.45);
        this.actionVisuals.spawnBurst(backX, 0.25, backZ, 0xd6d3d1, 1, 2.0, 0.45, 2.6);
      }

      this.player.x = activeVehicle.state.x;
      this.player.z = activeVehicle.state.z;
      this.player.heading = activeVehicle.state.heading;
      speedKmh = Math.abs(activeVehicle.state.speed) * 3.6;

      if (res.collided && res.impactSpeed > 6) {
        this.cameraShakeTrauma = Math.min(1, res.impactSpeed / 22);
        this.sound.playCollision(res.impactSpeed);
        this.actionVisuals.spawnBurst(activeVehicle.state.x, 0.85, activeVehicle.state.z, 0xfbbf24, 4, 4.5, 0.28, 0.8);
      }

      // Auto-align camera softly behind moving vehicle when user isn't dragging
      if (!this.isDraggingCamera && Math.abs(activeVehicle.state.speed) > 1.5) {
        let diff = activeVehicle.state.heading - this.cameraYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.cameraYaw += diff * (1 - Math.exp(-3.2 * dt));
      }
    } else {
      this.isNitroActive = false;
      this.nitroEnergy = Math.min(getNitroCapacity(this.nitroLevel), this.nitroEnergy + 12 * dt);
    }
    if (activeVehicle) {
      // already stepped above
    } else if (this.isRidingHorse) {
      // Real-time Ghodi (horse) gallop physics & jump!
      const maxGallop = input.sprint ? 17.5 : 10.5;
      const targetSpeed = input.forward * maxGallop;
      this.horseSpeed += (targetSpeed - this.horseSpeed) * Math.min(1, 5.5 * dt);
      if (Math.abs(input.right) > 0.05) {
        this.horseHeading -= input.right * 2.1 * dt;
      }
      const nx = this.horseX - Math.sin(this.horseHeading) * this.horseSpeed * dt;
      const nz = this.horseZ - Math.cos(this.horseHeading) * this.horseSpeed * dt;
      const resolved = resolveCircleAABB(nx, nz, 0.9, STATIC_COLLIDERS);
      this.horseX = resolved.x;
      this.horseZ = resolved.z;

      if (input.jumpJustPressed && this.horseY <= 0.02) {
        this.horseVy = 7.4;
        this.sound.playHorseNeigh();
      }
      this.horseVy -= 20 * dt;
      this.horseY += this.horseVy * dt;
      if (this.horseY < 0) {
        this.horseY = 0;
        this.horseVy = 0;
      }

      this.horsePhase += Math.abs(this.horseSpeed) * dt * 1.4;
      const horseGroundY = getGroundHeightAt(this.horseX, this.horseZ);
      const bob = this.horseY === 0 ? Math.abs(Math.sin(this.horsePhase)) * Math.min(0.24, Math.abs(this.horseSpeed) * 0.022) : 0;

      if (this.horseGroup) {
        this.horseGroup.position.set(this.horseX, horseGroundY + this.horseY + bob + 0.06, this.horseZ);
        this.horseGroup.rotation.y = this.horseHeading;
        this.horseGroup.rotation.x = this.horseY === 0 ? Math.sin(this.horsePhase * 2) * Math.min(0.06, Math.abs(this.horseSpeed) * 0.004) : -0.14;
      }

      this.player.x = this.horseX;
      this.player.z = this.horseZ;
      this.player.y = this.horseY;
      this.player.heading = this.horseHeading;
      speedKmh = Math.abs(this.horseSpeed) * 3.6;

      if (!this.isDraggingCamera && Math.abs(this.horseSpeed) > 1.2) {
        let diff = this.horseHeading - this.cameraYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.cameraYaw += diff * (1 - Math.exp(-3.4 * dt));
      }
    } else if (this.activeInteriorId) {
      // Dedicated fast indoor movement & room-wall clamping (zero outdoor draw calls!)
      const moveFwd = input.forward;
      const moveRight = input.right;
      const fwdX = -Math.sin(this.cameraYaw);
      const fwdZ = -Math.cos(this.cameraYaw);
      const rightX = Math.cos(this.cameraYaw);
      const rightZ = -Math.sin(this.cameraYaw);
      const wx = fwdX * moveFwd + rightX * moveRight;
      const wz = fwdZ * moveFwd + rightZ * moveRight;
      const mag = Math.hypot(wx, wz);
      const targetSpeed = mag > 0.05 ? (input.sprint ? 7.2 : 4.6) : 0;
      this.player.speed += (targetSpeed - this.player.speed) * Math.min(1, 10 * dt);
      if (mag > 0.05) {
        const nx = this.player.x + (wx / mag) * this.player.speed * dt;
        const nz = this.player.z + (wz / mag) * this.player.speed * dt;
        const clamped = clampPlayerToInterior(this.activeInteriorId, nx, nz, 0.5);
        this.player.x = clamped.x;
        this.player.z = clamped.z;
        this.player.heading = Math.atan2(-(wx / mag), -(wz / mag));
        this.player.walkPhase += dt * (input.sprint ? 12 : 8.5);
        this.sound.playFootstep(input.sprint);
      }
      speedKmh = this.player.speed * 3.6;
      this.playerRig.group.position.set(this.player.x, 0, this.player.z);
      this.playerRig.group.rotation.y = this.player.heading;
      const stride = Math.sin(this.player.walkPhase) * Math.min(1, this.player.speed / 4.5);
      if (this.playerRig.updateRealPose) {
        this.playerRig.updateRealPose(this.player.speed, this.player.walkPhase, this.elapsed);
      } else {
        this.playerRig.leftLeg.rotation.x = stride * 0.65;
        this.playerRig.rightLeg.rotation.x = -stride * 0.65;
        this.playerRig.leftArm.rotation.x = -stride * 0.55;
        this.playerRig.rightArm.rotation.x = stride * 0.55;
      }
      this.interiors.update(dt);
    } else {
      stepPlayerPhysics(this.player, input, this.cameraYaw, dt, STATIC_COLLIDERS);
      speedKmh = this.player.speed * 3.6;
      const pGroundY = getGroundHeightAt(this.player.x, this.player.z);

      // Animate player rig limbs & squash-stretch
      this.playerRig.group.position.set(this.player.x, pGroundY + this.player.y, this.player.z);
      this.playerRig.group.rotation.y = this.player.heading;

      const stride = Math.sin(this.player.walkPhase) * Math.min(1, this.player.speed / 5.5);
      if (this.playerRig.updateRealPose) {
        this.playerRig.updateRealPose(this.player.speed, this.player.walkPhase, this.elapsed);
      } else {
        this.playerRig.leftLeg.rotation.x = stride * 0.65;
        this.playerRig.rightLeg.rotation.x = -stride * 0.65;
        this.playerRig.leftArm.rotation.x = -stride * 0.55;
        this.playerRig.rightArm.rotation.x = stride * 0.55;
      }

      const stretchY = this.player.grounded ? 1 : 1 + Math.max(-0.1, Math.min(0.14, this.player.vy * 0.015));
      this.playerRig.bodyPivot.scale.set(1 / Math.sqrt(stretchY), stretchY, 1 / Math.sqrt(stretchY));

      if (this.player.grounded && this.player.speed > 1.2) {
        this.sound.playFootstep(input.sprint);
      }
    }

    if (this.horseMixer) {
      this.horseMixer.update(dt * (this.isRidingHorse ? 1.0 + Math.abs(this.horseSpeed) * 0.14 : 0.9));
    }

    const isNightOrRain =
      this.weather === 'rain' || this.timeOfDay < 6.2 || this.timeOfDay > 17.8;

    if (this.bloomPass) {
      this.bloomPass.enabled = isNightOrRain;
      this.bloomPass.strength = isNightOrRain ? 0.24 : 0.0;
    }

    if (!this.activeInteriorId) {
      // Sync all player-usable vehicle meshes (with distance visibility culling!)
      for (const v of this.vehicles) {
        if (v.state.isPlayerDriven && v !== activeVehicle) {
          v.state.isPlayerDriven = false;
        }
        if (v === activeVehicle) {
          v.rig.group.visible = true;
          this.syncVehicleRig(v.state, v.rig, isNightOrRain);
        } else {
          const vdx = v.state.x - this.player.x;
          const vdz = v.state.z - this.player.z;
          const isVisible = vdx * vdx + vdz * vdz < 220 * 220;
          v.rig.group.visible = isVisible;
          if (isVisible) {
            this.syncVehicleRig(v.state, v.rig, isNightOrRain);
          }
        }
      }

      // Step AI Traffic, NPCs, Police, Live Multiplayer Peers & Khet Farming
      this.stepTraffic(dt, isNightOrRain);
      this.stepNpcs(dt);
      this.stepPolice(dt, activeVehicle?.state ?? null);
      this.stepActionSystems(dt, activeVehicle?.state ?? null);
      this.stepRemotePeers(dt, isNightOrRain);
      this.world.updateWorldAnimations(dt);
    }
    for (const m of this.customMixers) m.update(dt);

    if (stepFarmPlots(this.farmPlots, dt)) {
      this.world.syncFarmVisuals(this.farmPlots);
    }
    if (activeVehicle && activeVehicle.state.spec.kind === 'tractor') {
      const farmRes = harvestWithTractor(this.farmPlots, activeVehicle.state.x, activeVehicle.state.z);
      if (farmRes.harvestedCount > 0) {
        this.money += farmRes.moneyEarned;
        this.world.syncFarmVisuals(this.farmPlots);
        this.sound.playMissionPing(true);
        this.showToast(
          UI_STRINGS[this.settings.language].tractorHarvestToast(
            farmRes.harvestedCount,
            farmRes.moneyEarned,
          ),
        );
      }
    }

    // Emit local state to Multiplayer Room at 20Hz
    if (this.elapsed - this.lastMpSync > 0.05) {
      this.lastMpSync = this.elapsed;
      this.mpClient.sendState({
        x: this.player.x,
        y: this.player.y,
        z: this.player.z,
        heading: this.player.heading,
        speed: activeVehicle ? activeVehicle.state.speed : this.player.speed,
        steerAngle: activeVehicle ? activeVehicle.state.steerAngle : 0,
        inVehicle: Boolean(activeVehicle),
        vehicleKind: activeVehicle?.state.spec.kind ?? 'suv_thar',
        vehicleColor: activeVehicle?.state.colorOverride ?? this.settings.tharColor,
        kurtaColor: this.settings.kurtaColor,
        hasPagdi: this.settings.hasPagdi,
        isBraking: Boolean(activeVehicle?.state.isBraking),
        honking: false,
        districtId: getDistrictAt(this.player.x, this.player.z).id,
      });
    }

    // Step Missions
    const missionRes = stepMissionState(
      this.missionState,
      { x: this.player.x, z: this.player.z },
      Boolean(activeVehicle),
      dt,
    );
    this.missionState = missionRes.next;
    const t = UI_STRINGS[this.settings.language];
    if (missionRes.event === 'objective_advance') {
      this.sound.playMissionPing(false);
      const activeM = getActiveMissionDef(this.missionState);
      if (activeM) {
        const obj = activeM.objectives[this.missionState.objectiveIndex];
        const objLabel = (obj && t.objectiveLabels[obj.id]) ?? obj?.label ?? '';
        this.showToast(t.nextObjectiveToast(objLabel));
      }
      this.gpsRecalcTimer = 0;
    } else if (missionRes.event === 'mission_complete') {
      this.money += missionRes.rewardMoney;
      this.wantedLevel = 0;
      this.policeUnits.forEach((p) => {
        p.state.sirenOn = false;
        p.rig.group.visible = false;
      });
      this.sound.playMissionPing(true);
      this.saveCurrentProgress();
      const nextM = getActiveMissionDef(this.missionState);
      const prevTitle =
        missionRes.completedMissionId != null
          ? (t.missionTitles[missionRes.completedMissionId] ?? missionRes.completedMissionTitle ?? '')
          : (missionRes.completedMissionTitle ?? '');
      this.lastCompletedMission = {
        id: missionRes.completedMissionId ?? 0,
        title: prevTitle,
        rewardMoney: missionRes.rewardMoney,
        nextTitle: nextM ? (t.missionTitles[nextM.id] ?? nextM.title) : null,
      };
      this.missionCompleteTimer = 6.5;
      if (nextM) {
        const nextTitle = t.missionTitles[nextM.id] ?? nextM.title;
        this.showToast(t.missionCompleteToast(prevTitle, missionRes.rewardMoney, nextTitle));
        if (nextM.wantedOnStart) {
          this.wantedLevel = nextM.wantedOnStart;
          this.activatePolicePursuit();
        }
      } else {
        this.gameOverReason = 'story_complete';
        this.gameOverDetails = `${t.storyCompleteTitle} — ₹${this.money.toLocaleString()}`;
        this.setScreenMode('gameover');
      }
      this.gpsRecalcTimer = 0;
    } else if (missionRes.event === 'mission_failed') {
      this.gameOverReason = 'mission_failed';
      this.gameOverDetails = this.missionState.failReason ?? t.missionFailedTitle;
      this.setScreenMode('gameover');
    }

    if (this.missionCompleteTimer > 0) {
      this.missionCompleteTimer -= dt;
      if (this.missionCompleteTimer <= 0) {
        this.lastCompletedMission = null;
      }
    }

    // GPS Path calculation every 0.5s
    const activeMission = getActiveMissionDef(this.missionState);
    const missionTarget =
      this.customWaypoint ??
      (activeMission ? activeMission.objectives[this.missionState.objectiveIndex]?.target ?? null : null);

    this.gpsRecalcTimer -= dt;
    if (missionTarget && this.gpsRecalcTimer <= 0) {
      this.gpsRecalcTimer = 0.5;
      this.cachedGpsPath = findGpsRoute({ x: this.player.x, z: this.player.z }, missionTarget);
    } else if (!missionTarget) {
      this.cachedGpsPath = [];
    }

    this.world.updateMissionVisuals(
      missionTarget?.x ?? null,
      missionTarget?.z ?? null,
      this.cachedGpsPath,
      this.elapsed,
    );

    // Update World Sky, Fog, Lights & Rain
    this.world.updateEnvironment(
      this.timeOfDay,
      this.weather,
      this.player.x,
      this.player.z,
      dt,
      this.elapsed,
    );

    // Vehicle headlight ground pool & tire dust / rain spray
    this.world.updateVehicleEffects(
      Boolean(activeVehicle),
      activeVehicle?.state.x ?? this.player.x,
      activeVehicle?.state.z ?? this.player.z,
      activeVehicle?.state.heading ?? this.player.heading,
      activeVehicle?.state.speed ?? 0,
      isNightOrRain,
      this.weather === 'rain',
      dt,
    );

    // Third-person smooth camera with wall pull-in & speed FOV kick
    this.updateFollowCamera(dt, speedKmh, activeVehicle !== null);

    // Audio loop
    this.sound.updateLoop({
      active: true,
      inVehicle: activeVehicle !== null,
      speedKmh,
      isRaining: this.weather === 'rain',
      wantedLevel: this.wantedLevel,
      timeSec: this.elapsed,
    });

    // Push HUD snapshot <= 8 Hz (cuts React re-renders & minimap repaints while driving)
    if (this.elapsed - this.lastHudPush > 0.125) {
      this.pushHudSnapshot(false);
    }
  }

  private syncVehicleRig(state: VehicleRuntime, rig: VehicleRig, isNightOrRain = false): void {
    const groundY = getGroundHeightAt(state.x, state.z);
    rig.group.position.set(state.x, groundY + state.y, state.z);
    rig.group.rotation.y = state.heading;
    rig.chassisGroup.rotation.x = state.pitch;
    rig.chassisGroup.rotation.z = state.roll;

    const spinSign = rig.wheelSpinSign ?? -1;
    for (const w of rig.wheels) {
      w.rotation.x = state.wheelSpin * spinSign;
    }
    for (const p of rig.frontSteerPivots) {
      p.rotation.y = state.steerAngle;
    }

    rig.headlights.emissiveIntensity = isNightOrRain ? 2.2 : 0.7;
    rig.taillights.emissiveIntensity = state.isBraking ? 2.4 : isNightOrRain ? 1.0 : 0.6;

    if (state.isPolice && rig.policeLightRed && rig.policeLightBlue) {
      const flash = Math.floor(this.elapsed * 8) % 2 === 0;
      rig.policeLightRed.emissiveIntensity = state.sirenOn ? (flash ? 2.2 : 0.2) : 0.2;
      rig.policeLightBlue.emissiveIntensity = state.sirenOn ? (!flash ? 2.2 : 0.2) : 0.2;
    }
  }

  private stepTraffic(dt: number, isNightOrRain = false): void {
    const sigState = this.world.getSignalStateAt(0, 0, this.elapsed);

    for (const agent of this.traffic) {
      const road = ROADS[agent.roadIndex];
      const isH = Math.abs(road.x2 - road.x1) >= Math.abs(road.z2 - road.z1);

      // Pause briefly at red traffic lights near intersections
      let stopForSignal = false;
      if (isH && sigState === 'ns_green') {
        if (Math.abs(agent.vehicle.x % 100) < 12) stopForSignal = true;
      } else if (!isH && sigState === 'ew_green') {
        if (Math.abs(agent.vehicle.z % 100) < 12) stopForSignal = true;
      }

      // Yield if player is directly in front
      const distPlayer = Math.hypot(agent.vehicle.x - this.player.x, agent.vehicle.z - this.player.z);
      if (distPlayer < 9) {
        stopForSignal = true;
      }

      const targetSpeed = stopForSignal ? 0 : agent.baseSpeed;
      agent.vehicle.speed += (targetSpeed - agent.vehicle.speed) * Math.min(1, 4 * dt);

      if (isH) {
        agent.vehicle.x += agent.dir * agent.vehicle.speed * dt;
        const minX = Math.min(road.x1, road.x2);
        const maxX = Math.max(road.x1, road.x2);
        if (agent.vehicle.x > maxX || agent.vehicle.x < minX) {
          agent.dir = agent.dir === 1 ? -1 : 1;
          agent.vehicle.x = THREE.MathUtils.clamp(agent.vehicle.x, minX, maxX);
          agent.vehicle.z = road.z1 + agent.dir * 3.4;
          agent.vehicle.heading = agent.dir === 1 ? -Math.PI / 2 : Math.PI / 2;
        }
      } else {
        agent.vehicle.z += agent.dir * agent.vehicle.speed * dt;
        const minZ = Math.min(road.z1, road.z2);
        const maxZ = Math.max(road.z1, road.z2);
        if (agent.vehicle.z > maxZ || agent.vehicle.z < minZ) {
          agent.dir = agent.dir === 1 ? -1 : 1;
          agent.vehicle.z = THREE.MathUtils.clamp(agent.vehicle.z, minZ, maxZ);
          agent.vehicle.x = road.x1 + agent.dir * 3.4;
          agent.vehicle.heading = agent.dir === 1 ? Math.PI : 0;
        }
      }

      agent.vehicle.wheelSpin += (agent.vehicle.speed / agent.vehicle.spec.wheelRadius) * dt;
      // Cull distant traffic rigs beyond 190m (physics stays live smoothly)
      const isTrafficVisible = distPlayer < 190;
      agent.rig.group.visible = isTrafficVisible;
      if (isTrafficVisible) {
        this.syncVehicleRig(agent.vehicle, agent.rig, isNightOrRain);
      }

      // Gentle bump check against player vehicle
      if (distPlayer < 3.2 && this.player.inVehicleId && agent.vehicle.speed > 2) {
        this.cameraShakeTrauma = Math.max(this.cameraShakeTrauma, 0.35);
      }
    }
  }

  private stepNpcs(dt: number): void {
    const px = this.player.x;
    const pz = this.player.z;
    const frameParity = this.frameCounter & 1;
    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      const dx = npc.x - px;
      const dz = npc.z - pz;
      const distSq = dx * dx + dz * dz;
      // Distance LOD & visibility cull if far from player (stops GPU skinning all 104 NPCs across NCR!)
      if (distSq > 95 * 95) {
        npc.rig.group.visible = false;
        continue;
      }
      npc.rig.group.visible = true;

      if (npc.panicTimer > 0) npc.panicTimer -= dt;
      const moveSpeed = npc.panicTimer > 0 ? npc.speed * 2.2 : npc.speed;

      npc.x += -Math.sin(npc.heading) * moveSpeed * dt;
      npc.z += -Math.cos(npc.heading) * moveSpeed * dt;

      const distHomeSq = (npc.x - npc.homeX) ** 2 + (npc.z - npc.homeZ) ** 2;
      if (distHomeSq > npc.roamRadius * npc.roamRadius) {
        npc.heading += Math.PI * 0.75;
      }

      // Only run AABB collision on nearby NPCs
      if (distSq < 60 * 60) {
        const resolved = resolveCircleAABB(npc.x, npc.z, 0.4, STATIC_COLLIDERS);
        if (resolved.hit) {
          npc.x = resolved.x;
          npc.z = resolved.z;
          npc.heading += Math.PI * 0.5;
        }
      }

      npc.walkPhase += moveSpeed * dt * 2.2;
      npc.rig.group.position.set(npc.x, 0, npc.z);
      npc.rig.group.rotation.y = npc.heading;

      // Stagger bone pose math every 2nd frame for NPCs > 34m away
      if (distSq > 34 * 34 && (i & 1) !== frameParity) continue;

      if (npc.rig.updateRealPose) {
        npc.rig.updateRealPose(moveSpeed, npc.walkPhase, this.elapsed);
      } else {
        const swing = Math.sin(npc.walkPhase) * 0.5;
        npc.rig.leftLeg.rotation.x = swing;
        npc.rig.rightLeg.rotation.x = -swing;
        npc.rig.leftArm.rotation.x = -swing * 0.8;
        npc.rig.rightArm.rotation.x = swing * 0.8;
      }
    }
  }

  private stepPolice(dt: number, playerVehicle: VehicleRuntime | null): void {
    if (this.wantedLevel <= 0) return;

    let closestPoliceDist = Infinity;
    for (const p of this.policeUnits) {
      const dx = this.player.x - p.state.x;
      const dz = this.player.z - p.state.z;
      const dist = Math.hypot(dx, dz);
      closestPoliceDist = Math.min(closestPoliceDist, dist);

      const targetHeading = Math.atan2(-dx, -dz);
      let diff = targetHeading - p.state.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      const steerInput = THREE.MathUtils.clamp(-diff * 1.4, -1, 1);
      const res = stepVehiclePhysics(
        p.state,
        {
          forward: dist > 6 ? 1 : 0,
          right: steerInput,
          sprint: false,
          jumpOrHandbrake: dist < 5,
          jumpJustPressed: false,
        },
        dt,
        STATIC_COLLIDERS,
        this.weather === 'rain',
      );
      if (res.collided) {
        p.state.heading += 0.45;
      }
      this.syncVehicleRig(p.state, p.rig);

      if (dist < 3.6 && !this.externalModalOpen) {
        this.player.health = Math.max(0, this.player.health - 12 * dt);
        this.cameraShakeTrauma = Math.max(this.cameraShakeTrauma, 0.25);
        if (this.player.health <= 0) {
          this.triggerWasted();
          return;
        }
      }
    }

    const playerSpeed = playerVehicle ? Math.abs(playerVehicle.speed) : this.player.speed;
    if (!this.externalModalOpen && closestPoliceDist < 5.5 && playerSpeed < 2.2) {
      this.bustTimer += dt;
      if (this.bustTimer > 3.2) {
        this.gameOverReason = 'busted';
        this.gameOverDetails = 'Delhi Police PCR boxed you in! Pay bail or retry the escape.';
        this.setScreenMode('gameover');
      }
    } else {
      this.bustTimer = Math.max(0, this.bustTimer - dt * 1.5);
    }

      if (closestPoliceDist > 155) {
      this.wantedCooldown += dt;
      if (this.wantedCooldown > 8) {
        this.wantedLevel = 0;
        this.wantedCooldown = 0;
        this.policeUnits.forEach((p) => {
          p.state.sirenOn = false;
          p.rig.group.visible = false;
        });
        this.showToast(UI_STRINGS[this.settings.language].policeEvadedToast);
      }
    } else {
      this.wantedCooldown = 0;
    }
  }

  private updateFollowCamera(dt: number, speedKmh: number, inVehicle: boolean): void {
    const interiorDef = getInteriorById(this.activeInteriorId);
    // Optional Cinematic Camera Mode [V]: sweeping golden-hour hero tracking while controls stay 100% live!
    const useCine = this.cinematicCamera && !interiorDef;
    const baseDist = interiorDef
      ? 5.6
      : useCine
        ? (inVehicle ? 11.2 : 9.4) + Math.sin(this.elapsed * 0.45) * 1.4
        : this.zoomDistances[this.cameraZoomIndex] + (inVehicle ? 1.5 : 0);
    const pitch = interiorDef
      ? Math.max(-0.08, Math.min(this.cameraPitch, 0.14))
      : useCine
        ? 0.21 + Math.sin(this.elapsed * 0.28) * 0.08
        : this.cameraPitch;
    const activeYaw = useCine
      ? this.cameraYaw + Math.sin(this.elapsed * 0.24) * 0.95 + (this.showcaseMode ? this.elapsed * 0.18 : 0)
      : this.cameraYaw;
    const groundY = interiorDef ? 0 : getGroundHeightAt(this.player.x, this.player.z);
    const targetY =
      groundY + this.player.y + (interiorDef ? 1.8 : inVehicle || this.isRidingHorse ? 1.8 : 1.5);

    _camTarget.set(this.player.x, targetY, this.player.z);

    const horizDist = Math.cos(pitch) * baseDist;
    const vertDist = Math.sin(pitch) * baseDist;

    _camDesiredPos.set(
      this.player.x + Math.sin(activeYaw) * horizDist,
      targetY + vertDist,
      this.player.z + Math.cos(activeYaw) * horizDist,
    );

    if (interiorDef) {
      // Keep camera snugly inside interior room walls and below ceiling
      _camDesiredPos.x = Math.max(
        interiorDef.originX - interiorDef.width * 0.5 + 0.55,
        Math.min(interiorDef.originX + interiorDef.width * 0.5 - 0.55, _camDesiredPos.x),
      );
      _camDesiredPos.z = Math.max(
        interiorDef.originZ - interiorDef.depth * 0.5 + 0.55,
        Math.min(interiorDef.originZ + interiorDef.depth * 0.5 - 0.55, _camDesiredPos.z),
      );
      _camDesiredPos.y = Math.max(1.0, Math.min(interiorDef.height - 0.45, _camDesiredPos.y));
    }

    // Ultra-fast zero-alloc analytical Ray-vs-AABB camera pull-in (replaces expensive recursive mesh raycaster!)
    _rayOrigin.copy(_camTarget);
    _rayDir.copy(_camDesiredPos).sub(_camTarget);
    const fullDist = _rayDir.length();
    if (!interiorDef && fullDist > 0.1) {
      const invDx = Math.abs(_rayDir.x) > 1e-6 ? fullDist / _rayDir.x : 1e9;
      const invDy = Math.abs(_rayDir.y) > 1e-6 ? fullDist / _rayDir.y : 1e9;
      const invDz = Math.abs(_rayDir.z) > 1e-6 ? fullDist / _rayDir.z : 1e9;
      let nearest = fullDist;
      for (let i = 0; i < STATIC_COLLIDERS.length; i++) {
        const box = STATIC_COLLIDERS[i];
        // Quick skip for low walls/river barriers and far-away buildings
        if (box.height < 3.0) continue;
        const tx1 = (box.minX - _rayOrigin.x) * invDx;
        const tx2 = (box.maxX - _rayOrigin.x) * invDx;
        const tminX = tx1 < tx2 ? tx1 : tx2;
        const tmaxX = tx1 > tx2 ? tx1 : tx2;
        const tz1 = (box.minZ - _rayOrigin.z) * invDz;
        const tz2 = (box.maxZ - _rayOrigin.z) * invDz;
        const tminZ = tz1 < tz2 ? tz1 : tz2;
        const tmaxZ = tz1 > tz2 ? tz1 : tz2;
        const tEnter = tminX > tminZ ? tminX : tminZ;
        const tExit = tmaxX < tmaxZ ? tmaxX : tmaxZ;
        if (tExit < 0 || tEnter > tExit || tEnter > nearest || tEnter < 0.05) continue;
        const ty1 = (0 - _rayOrigin.y) * invDy;
        const ty2 = (box.height - _rayOrigin.y) * invDy;
        const tminY = ty1 < ty2 ? ty1 : ty2;
        const tmaxY = ty1 > ty2 ? ty1 : ty2;
        const tE = tEnter > tminY ? tEnter : tminY;
        const tX = tExit < tmaxY ? tExit : tmaxY;
        if (tX >= tE && tE > 0.05 && tE < nearest) {
          nearest = tE;
        }
      }
      if (nearest < fullDist) {
        _rayDir.divideScalar(fullDist);
        const pull = Math.max(2.0, nearest - 0.65);
        _camDesiredPos.copy(_rayOrigin).addScaledVector(_rayDir, pull);
      }
    }

    const dampFactor = 1 - Math.exp(-10 * dt);
    this.camera.position.lerp(_camDesiredPos, dampFactor);

    // Trauma camera shake
    if (this.cameraShakeTrauma > 0.001) {
      const shake = this.cameraShakeTrauma * this.cameraShakeTrauma * 0.45;
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake;
      this.cameraShakeTrauma = Math.max(0, this.cameraShakeTrauma - 2.2 * dt);
    }

    // Dynamic FOV kick when driving fast / boosting nitro
    const targetFov = 60 + Math.min(14, (speedKmh / 140) * 12) + (this.isNitroActive ? 8 : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, 6 * dt);
      this.camera.updateProjectionMatrix();
    }

    this.camera.lookAt(_camTarget);
  }

  private pushHudSnapshot(force: boolean): void {
    if (!force && this.disposed) return;
    this.lastHudPush = this.elapsed;

    const t = UI_STRINGS[this.settings.language];
    const activeInterior = getInteriorById(this.activeInteriorId);
    const hudWorldX = activeInterior ? activeInterior.entryX : this.player.x;
    const hudWorldZ = activeInterior ? activeInterior.entryZ : this.player.z;
    const district = getDistrictAt(hudWorldX, hudWorldZ);
    const districtLabel = activeInterior
      ? this.settings.language === 'en'
        ? activeInterior.nameEn
        : this.settings.language === 'hi'
          ? activeInterior.nameHi
          : activeInterior.nameHr
      : t.districtNames[district.id];
    const activeVehicle = this.player.inVehicleId
      ? this.vehicles.find((v) => v.state.id === this.player.inVehicleId)?.state ?? null
      : null;

    let nearbyVehicleName: string | null = null;
    let interactPrompt: string | null = null;
    let isNearChaiStall = false;
    let isNearHaweli =
      Math.hypot(this.player.x - HAWELI_SAFEHOUSE.x, this.player.z - HAWELI_SAFEHOUSE.z) < 70;
    let nearbyFarmAction: 'plant' | 'water' | 'harvest' | null = null;

    if (this.activeInteriorId) {
      const st = findNearestInteriorStation(this.activeInteriorId, this.player.x, this.player.z);
      if (st) {
        const lbl =
          this.settings.language === 'en' ? st.labelEn : this.settings.language === 'hi' ? st.labelHi : st.labelHr;
        interactPrompt = `[E] ${lbl}`;
      }
    } else if (this.isRidingHorse) {
      interactPrompt =
        this.settings.language === 'en'
          ? 'Riding Haweli Ghodi · [Shift] Gallop · [Space] Jump · [E] Dismount'
          : 'घोड़ी सवारी · [Shift] सरपट · [Space] कूद · [E] उतर';
    } else if (activeVehicle) {
      const ncrSpot = findNearestInteractiveSpot(this.player.x, this.player.z);
      if (ncrSpot && ncrSpot.kind === 'petrol') {
        interactPrompt =
          this.settings.language === 'en'
            ? `[E] Refuel & Repair (-₹${ncrSpot.cost ?? 100})`
            : `[E] टंकी फुल + रिपेयर (-₹${ncrSpot.cost ?? 100})`;
      }
    } else if (!activeVehicle) {
      let bestDist = 4.6;
      for (const v of this.vehicles) {
        const d = Math.hypot(v.state.x - this.player.x, v.state.z - this.player.z);
        if (d < bestDist) {
          bestDist = d;
          nearbyVehicleName = v.state.spec.displayName;
        }
      }
      const entry = findNearestInteriorEntry(this.player.x, this.player.z);
      const ncrSpot = findNearestInteractiveSpot(this.player.x, this.player.z);
      if (entry) {
        const lbl =
          this.settings.language === 'en'
            ? entry.nameEn
            : this.settings.language === 'hi'
              ? entry.nameHi
              : entry.nameHr;
        interactPrompt = `[E] ${this.settings.language === 'en' ? 'Enter' : 'अंदर जाएँ'} · ${lbl}`;
      } else if (nearbyVehicleName) {
        interactPrompt =
          this.settings.language === 'en'
            ? `[F] Ride / Drive ${nearbyVehicleName}`
            : `[F] ${nearbyVehicleName} चला (Enter/Exit)`;
      } else if (Math.hypot(this.player.x - this.horseX, this.player.z - this.horseZ) < 4.5) {
        interactPrompt =
          this.settings.language === 'en'
            ? '[E] Ride Haweli Ghodi (Horse)'
            : '[E] हवेली की घोड़ी पे बैठ';
      } else if (ncrSpot) {
        const lbl =
          this.settings.language === 'en'
            ? ncrSpot.nameEn
            : this.settings.language === 'hi'
              ? ncrSpot.nameHi
              : ncrSpot.nameHr;
        const verb =
          ncrSpot.kind === 'hookah'
            ? 'Hookah'
            : ncrSpot.kind === 'food'
              ? `Eat ₹${ncrSpot.cost ?? 0}`
              : ncrSpot.kind === 'petrol'
                ? `Refuel & Repair ₹${ncrSpot.cost ?? 100}`
                : ncrSpot.kind === 'rail_museum'
                  ? 'Blow Steam Whistle'
                  : ncrSpot.kind === 'daangar'
                    ? 'Interact'
                    : 'Visit';
        interactPrompt = `[E] ${lbl} · ${verb}`;
      } else if (Math.hypot(this.player.x - -13, this.player.z - 45) < 8) {
        isNearChaiStall = true;
        interactPrompt = t.chaiPrompt;
      } else if (
        Math.hypot(this.player.x - HAWELI_SAFEHOUSE.x, this.player.z - HAWELI_SAFEHOUSE.z) <
        HAWELI_SAFEHOUSE.radius
      ) {
        interactPrompt = t.haweliRestPrompt;
      } else {
        const farmHit = findNearestFarmPlot(this.farmPlots, this.player.x, this.player.z, 5.2);
        if (farmHit) {
          nearbyFarmAction = farmHit.action;
          const seedLabel = this.selectedCrop === 'wheat' ? t.cropWheat : t.cropCorn;
          if (farmHit.action === 'plant') {
            interactPrompt = t.plantPrompt(seedLabel, this.selectedCrop === 'wheat' ? 50 : 80);
          } else if (farmHit.action === 'water') {
            interactPrompt = t.waterPrompt;
          } else {
            const cropName = farmHit.plot.crop === 'corn' ? t.cropCorn : t.cropWheat;
            interactPrompt = t.harvestPrompt(
              cropName,
              farmHit.plot.crop === 'corn' ? 820 : 550,
            );
          }
        }
      }
    }

    const farmPlotsReady = this.farmPlots.filter((p) => p.crop && p.stage >= 4).length;
    const farmPlotsPlanted = this.farmPlots.filter((p) => p.crop && p.stage > 0).length;

    const activeMission = getActiveMissionDef(this.missionState);
    const currentObj = activeMission
      ? activeMission.objectives[this.missionState.objectiveIndex] ?? null
      : null;
    const gpsTarget = this.customWaypoint ?? currentObj?.target ?? null;
    const missionDistanceM = gpsTarget
      ? Math.round(Math.hypot(gpsTarget.x - hudWorldX, gpsTarget.z - hudWorldZ))
      : null;

    this.onHudUpdate({
      screen: this.screenMode,
      health: Math.round(this.player.health),
      stamina: Math.round(this.player.stamina),
      money: this.money,
      wantedLevel: this.wantedLevel,
      districtName: districtLabel,
      districtId: district.id,
      inVehicle: activeVehicle !== null || this.isRidingHorse,
      vehicleName: this.isRidingHorse
        ? this.settings.language === 'en'
          ? 'Haweli Ghodi'
          : 'हवेली घोड़ी'
        : activeVehicle
          ? activeVehicle.spec.displayName
          : t.onFoot,
      speedKmh: Math.round(
        (this.isRidingHorse
          ? Math.abs(this.horseSpeed)
          : activeVehicle
            ? Math.abs(activeVehicle.speed)
            : this.player.speed) * 3.6,
      ),
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      missionId: activeMission?.id ?? null,
      objectiveId: currentObj?.id ?? null,
      missionTitle: activeMission ? (t.missionTitles[activeMission.id] ?? activeMission.title) : t.freeRoamTitle,
      objectiveLabel: currentObj
        ? (t.objectiveLabels[currentObj.id] ?? currentObj.label)
        : t.freeRoamObjective,
      missionTimer: this.missionState.timerRemaining,
      missionDistanceM,
      interactPrompt,
      isNearChaiStall,
      isNearHaweli,
      nearbyFarmAction,
      selectedCrop: this.selectedCrop,
      farmPlotsReady,
      farmPlotsPlanted,
      nearbyVehicleName,
      toastMessage: this.toastMessage,
      playerPos: { x: hudWorldX, z: hudWorldZ },
      playerHeading: this.player.heading,
      gpsTarget,
      gpsPath: this.cachedGpsPath,
      completedMissionsCount: this.missionState.completedMissionIds.length,
      totalMissionsCount: 9,
      gameOverReason: this.gameOverReason,
      gameOverDetails: this.gameOverDetails,
      mpConnected: this.mpConnected,
      mpRoom: this.mpRoom,
      mpPlayerCount: this.mpPlayerCount,
      mpLatencyMs: this.mpLatencyMs,
      mpTransport: this.mpTransport,
      remotePeers: Array.from(this.remotePeers.values()).map((peer) => ({
        id: peer.state.id,
        name: peer.state.name,
        x: peer.curX,
        z: peer.curZ,
        heading: peer.curHeading,
        inVehicle: peer.state.inVehicle,
        districtId: peer.state.districtId,
      })),
      activeWeapon: this.activeWeapon,
      unlockedWeapons: this.unlockedWeapons,
      ammoInMag: this.ammoByWeapon[this.activeWeapon],
      ammoMaxMag: WEAPONS[this.activeWeapon].magSize,
      isReloading: this.reloadTimer > 0,
      streetCred: this.streetCred,
      rankTitle:
        this.settings.language === 'en'
          ? getRankForCred(this.streetCred).titleEn
          : getRankForCred(this.streetCred).titleHi,
      rankLevel: getRankForCred(this.streetCred).level,
      ownedTerritoryIds: this.ownedTerritoryIds,
      empireIncomePerCycle: calcEmpireIncome(this.ownedTerritoryIds),
      activeShowdownName: this.activeShowdownId
        ? (this.settings.language === 'en'
            ? TERRITORIES.find((x) => x.id === this.activeShowdownId)?.nameEn
            : TERRITORIES.find((x) => x.id === this.activeShowdownId)?.nameHi) ?? null
        : null,
      activeShowdownRivalsLeft: this.actionVisuals.rivals.filter(
        (r) => r.territoryId === this.activeShowdownId && r.alive,
      ).length,
      heistPhase: this.heistState.phase,
      heistTimerSec: this.heistState.timerSec,
      nitroPct: Math.round((this.nitroEnergy / getNitroCapacity(this.nitroLevel)) * 100),
      isNitroActive: this.isNitroActive,
      nitroLevel: this.nitroLevel,
      armorLevel: this.armorLevel,
      radioStation: this.radioStation,
      hitMarkerActive: this.hitMarkerTimer > 0,
      floatingPopups: this.floatingPopups.map((p) => ({ id: p.id, text: p.text, color: p.color })),
      cinematicCamera: this.cinematicCamera,
      showcaseMode: this.showcaseMode,
      showcaseStep: this.showcaseStep,
      lastCompletedMission: this.lastCompletedMission,
    });
  }

  // --- Gangstar Mirage City-tier Action, Black Market, Empire & Radio Methods ---

  private pushPopup(text: string, color: 'amber' | 'emerald' | 'red' | 'sky'): void {
    this.floatingPopups.push({ id: this.popupSeq++, text, color, ttl: 1.5 });
    if (this.floatingPopups.length > 4) this.floatingPopups.shift();
  }

  public selectWeapon(weaponId: WeaponId): void {
    if (!this.unlockedWeapons.includes(weaponId)) {
      this.showToast(
        this.settings.language === 'en'
          ? `${WEAPONS[weaponId].nameEn} locked! Open Black Market [B] to buy.`
          : `${WEAPONS[weaponId].nameHi} लॉक है! [B] ब्लैक मार्केट से खरीदें।`,
      );
      return;
    }
    this.activeWeapon = weaponId;
    this.reloadTimer = 0;
    this.pushHudSnapshot(true);
  }

  public buyOrEquipWeapon(weaponId: WeaponId): void {
    if (this.unlockedWeapons.includes(weaponId)) {
      this.selectWeapon(weaponId);
      return;
    }
    const def = WEAPONS[weaponId];
    if (this.money < def.cost) {
      this.showToast(UI_STRINGS[this.settings.language].notEnoughCashToast);
      return;
    }
    this.money -= def.cost;
    this.unlockedWeapons = [...this.unlockedWeapons, weaponId];
    this.ammoByWeapon[weaponId] = def.magSize;
    this.activeWeapon = weaponId;
    this.sound.playCashPickup();
    this.pushPopup(`+ ${def.nameEn}`, 'amber');
    this.showToast(
      this.settings.language === 'en'
        ? `Purchased & equipped ${def.nameEn}! Click or press J to fire.`
        : `${def.nameHi} खरीद ली! Click या J दबा के चलाएँ।`,
    );
    this.saveCurrentProgress();
    this.pushHudSnapshot(true);
  }

  public upgradeNitro(): void {
    if (this.nitroLevel >= 4) return;
    const cost = getUpgradeCost(this.nitroLevel);
    if (this.money < cost) {
      this.showToast(UI_STRINGS[this.settings.language].notEnoughCashToast);
      return;
    }
    this.money -= cost;
    this.nitroLevel++;
    this.nitroEnergy = getNitroCapacity(this.nitroLevel);
    this.sound.playCashPickup();
    this.pushPopup(`NITRO LV.${this.nitroLevel}`, 'sky');
    this.saveCurrentProgress();
    this.pushHudSnapshot(true);
  }

  public upgradeArmor(): void {
    if (this.armorLevel >= 4) return;
    const cost = getUpgradeCost(this.armorLevel);
    if (this.money < cost) {
      this.showToast(UI_STRINGS[this.settings.language].notEnoughCashToast);
      return;
    }
    this.money -= cost;
    this.armorLevel++;
    this.player.health = 100;
    this.sound.playCashPickup();
    this.pushPopup(`ARMOR LV.${this.armorLevel}`, 'emerald');
    this.saveCurrentProgress();
    this.pushHudSnapshot(true);
  }

  public buyMedkit(): void {
    const cost = 250;
    if (this.money < cost) {
      this.showToast(UI_STRINGS[this.settings.language].notEnoughCashToast);
      return;
    }
    this.money -= cost;
    this.player.health = 100;
    this.player.stamina = 100;
    this.sound.playFoodEat();
    this.pushPopup('+100 HP', 'emerald');
    this.pushHudSnapshot(true);
  }

  public cycleRadioStation(): void {
    const idx = RADIO_STATIONS.findIndex((s) => s.id === this.radioStation);
    const next = RADIO_STATIONS[(idx + 1) % RADIO_STATIONS.length];
    this.radioStation = next.id;
    this.sound.unlock();
    this.sound.setRadioStation(next.id);
    this.showToast(`Radio: ${next.label}`);
    this.pushHudSnapshot(true);
  }

  private startReload(): void {
    const def = WEAPONS[this.activeWeapon];
    if (def.isMelee || this.reloadTimer > 0) return;
    this.reloadTimer = def.reloadSec;
    this.showToast(this.settings.language === 'en' ? 'Reloading...' : 'रीलोड...');
    this.pushHudSnapshot(true);
  }

  public startTerritoryShowdown(territoryId: string): void {
    const terr = TERRITORIES.find((t) => t.id === territoryId);
    if (!terr) return;
    if (this.ownedTerritoryIds.includes(territoryId)) {
      this.showToast(
        this.settings.language === 'en'
          ? `${terr.nameEn} is already your syndicate turf!`
          : `${terr.nameHi} पहले से आपके कब्जे में है!`,
      );
      return;
    }
    if (this.activeInteriorId) this.exitInterior();
    this.activeShowdownId = terr.id;
    this.actionVisuals.spawnRivalSquad(terr);
    this.wantedLevel = Math.max(this.wantedLevel, 1);
    this.activatePolicePursuit();
    this.showToast(
      this.settings.language === 'en'
        ? `SHOWDOWN: Clear ${terr.rivalCount} rivals at ${terr.nameEn}!`
        : `गैंग वॉर: ${terr.nameHi} में ${terr.rivalCount} दुश्मनों को निपटाओ!`,
    );
    this.pushHudSnapshot(true);
  }

  public fastTravelToTerritory(territoryId: string): void {
    const terr = TERRITORIES.find((t) => t.id === territoryId);
    if (!terr) return;
    if (this.activeInteriorId) this.exitInterior();
    this.player.x = terr.x + 12;
    this.player.z = terr.z + 12;
    this.player.inVehicleId = null;
    this.playerRig.group.visible = true;
    this.cameraYaw = Math.PI * 0.25;
    this.snapFollowCamera();
    this.setScreenMode('playing');
    if (!this.ownedTerritoryIds.includes(terr.id)) {
      this.startTerritoryShowdown(terr.id);
    }
  }

  public startBankHeist(): void {
    if (this.heistState.phase !== 'ready') {
      this.showToast(
        this.settings.language === 'en'
          ? 'Bank Vault on cooldown. Come back shortly!'
          : 'बैंक तिजोरी कूलडाउन पर है!',
      );
      return;
    }
    if (this.activeInteriorId) this.exitInterior();
    this.heistState = { phase: 'cracking', timerSec: CP_VAULT_HEIST.crackDurationSec };
    this.wantedLevel = CP_VAULT_HEIST.wantedLevel;
    this.activatePolicePursuit();
    this.sound.playMissionPing(true);
    this.pushPopup('HEIST STARTED!', 'amber');
    this.showToast(
      this.settings.language === 'en'
        ? `VAULT CRACKING (${CP_VAULT_HEIST.crackDurationSec}s)! Stay inside CP Vault perimeter!`
        : `तिजोरी खुल रही है (${CP_VAULT_HEIST.crackDurationSec}s)! पास डटे रहो!`,
    );
    this.actionVisuals.syncTerritoryColors(this.ownedTerritoryIds, false);
    this.pushHudSnapshot(true);
  }

  public fastTravelToVaultHeist(): void {
    if (this.activeInteriorId) this.exitInterior();
    this.player.x = CP_VAULT_HEIST.x;
    this.player.z = CP_VAULT_HEIST.z + 4;
    this.player.inVehicleId = null;
    this.playerRig.group.visible = true;
    this.cameraYaw = 0;
    this.snapFollowCamera();
    this.setScreenMode('playing');
    if (this.heistState.phase === 'ready') this.startBankHeist();
  }

  public performWeaponAttack(): void {
    if (this.screenMode !== 'playing' || this.activeInteriorId || this.externalModalOpen) return;
    if (this.weaponCooldown > 0 || this.reloadTimer > 0) return;

    const wDef = WEAPONS[this.activeWeapon];
    if (wDef.isMelee && this.player.inVehicleId) {
      this.showToast(
        this.settings.language === 'en'
          ? 'Step out [F] for melee, or equip Pistol/Rifle [3/4] for drive-by!'
          : 'हाथापाई के लिए बाहर उतरो [F], या गाड़ी से फायर करने को पिस्टल [3] लो!',
      );
      return;
    }
    if (!wDef.isMelee) {
      if (this.ammoByWeapon[this.activeWeapon] <= 0) {
        this.startReload();
        return;
      }
      this.ammoByWeapon[this.activeWeapon]--;
      if (this.ammoByWeapon[this.activeWeapon] === 0) {
        this.reloadTimer = wDef.reloadSec;
      }
    }

    this.weaponCooldown = wDef.cooldownSec;
    this.sound.playWeaponFire(wDef.id);
    this.cameraShakeTrauma = Math.min(1, this.cameraShakeTrauma + (wDef.isMelee ? 0.14 : 0.2));

    // Aim-assist lock against alive rivals inside forward cone
    const aimTarget = findBestAimTarget(
      this.player.x,
      this.player.z,
      this.cameraYaw,
      wDef.range,
      this.actionVisuals.rivals,
      0.8,
    );

    const fx = -Math.sin(this.cameraYaw);
    const fz = -Math.cos(this.cameraYaw);
    const muzzleX = this.player.x + fx * 0.8;
    const muzzleY = 1.45;
    const muzzleZ = this.player.z + fz * 0.8;

    if (!wDef.isMelee) {
      this.actionVisuals.spawnBurst(muzzleX, muzzleY, muzzleZ, 0xfde047, 2, 1.5, 0.1, 0.8);
    }

    if (aimTarget) {
      const rival = this.actionVisuals.rivals.find((r) => r.id === aimTarget.id);
      if (rival) {
        this.player.heading = Math.atan2(-(rival.x - this.player.x), -(rival.z - this.player.z));
        this.actionVisuals.spawnTracer(muzzleX, muzzleY, muzzleZ, rival.x, 1.35, rival.z, wDef.tracerColor);
        this.actionVisuals.spawnBurst(rival.x, 1.3, rival.z, 0xef4444, 5, 4.2, 0.28, 0.9);
        rival.hp -= wDef.damage;
        rival.hitFlashTimer = 0.18;
        this.hitMarkerTimer = 0.18;
        this.sound.playHitConfirm();
        this.pushPopup(`-${wDef.damage}`, 'red');

        if (rival.hp <= 0) {
          rival.alive = false;
          rival.rig.group.visible = false;
          const dropCash = 320 + Math.floor(Math.random() * 240);
          this.actionVisuals.spawnLoot(rival.x, rival.z, dropCash, 35);
          this.actionVisuals.spawnBurst(rival.x, 1.0, rival.z, 0xfacc15, 6, 5.0, 0.35, 1.2);
          this.streetCred += 25;
          this.pushPopup('+25 CRED', 'sky');

          // Check territory cleared
          if (this.activeShowdownId === rival.territoryId) {
            const left = this.actionVisuals.rivals.filter(
              (r) => r.territoryId === rival.territoryId && r.alive,
            ).length;
            if (left === 0) {
              const terr = TERRITORIES.find((t) => t.id === rival.territoryId);
              if (terr && !this.ownedTerritoryIds.includes(terr.id)) {
                this.ownedTerritoryIds = [...this.ownedTerritoryIds, terr.id];
                this.money += terr.captureCash;
                this.streetCred += terr.credReward;
                this.activeShowdownId = null;
                this.sound.playMissionPing(true);
                this.actionVisuals.syncTerritoryColors(
                  this.ownedTerritoryIds,
                  this.heistState.phase === 'ready',
                );
                this.pushPopup(`+${terr.captureCash} TURF!`, 'emerald');
                this.showToast(
                  this.settings.language === 'en'
                    ? `TERRITORY CLAIMED: ${terr.nameEn}! +₹${terr.captureCash} & +₹${terr.payoutPerCycle}/30s passive!`
                    : `अड्डा कब्जे में: ${terr.nameHi}! +₹${terr.captureCash} और हर 30s ₹${terr.payoutPerCycle} कमाई!`,
                );
                this.saveCurrentProgress();
              }
            }
          }
        }
      }
    } else if (!wDef.isMelee) {
      this.actionVisuals.spawnTracer(
        muzzleX,
        muzzleY,
        muzzleZ,
        muzzleX + fx * Math.min(28, wDef.range),
        1.25,
        muzzleZ + fz * Math.min(28, wDef.range),
        wDef.tracerColor,
      );
    }

    this.pushHudSnapshot(true);
  }

  private stepActionSystems(dt: number, activeVehicle: VehicleRuntime | null): void {
    this.weaponCooldown = Math.max(0, this.weaponCooldown - dt);
    this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.ammoByWeapon[this.activeWeapon] = WEAPONS[this.activeWeapon].magSize;
        this.reloadTimer = 0;
      }
    }
    this.floatingPopups = this.floatingPopups
      .map((p) => ({ ...p, ttl: p.ttl - dt }))
      .filter((p) => p.ttl > 0);

    // Auto-start showdown only when entering an unowned territory ring on foot
    if (!this.activeShowdownId && !this.activeInteriorId && !activeVehicle && !this.isRidingHorse && !this.externalModalOpen) {
      for (const terr of TERRITORIES) {
        if (this.ownedTerritoryIds.includes(terr.id)) continue;
        if (Math.hypot(this.player.x - terr.x, this.player.z - terr.z) < 9.5) {
          this.startTerritoryShowdown(terr.id);
          break;
        }
      }
    }

    // Passive empire income every 30s from owned territories
    const passive = calcEmpireIncome(this.ownedTerritoryIds);
    if (passive > 0) {
      this.empireIncomeTimer += dt;
      if (this.empireIncomeTimer >= 30) {
        this.empireIncomeTimer = 0;
        this.money += passive;
        this.sound.playCashPickup();
        this.pushPopup(`+₹${passive} EMPIRE`, 'emerald');
        this.showToast(
          this.settings.language === 'en'
            ? `Syndicate Turf Payout: +₹${passive}`
            : `अड्डों से कमाई: +₹${passive}`,
        );
      }
    }

    // Step Bank Heist state machine
    const hRes = stepHeistState(this.heistState, dt, { x: this.player.x, z: this.player.z });
    this.heistState = hRes.next;
    if (hRes.event === 'cracked') {
      this.sound.playMissionPing(true);
      this.customWaypoint = { ...CP_VAULT_HEIST.escapePoint };
      this.showToast(
        this.settings.language === 'en'
          ? 'VAULT CRACKED! Escape to Choudhary Haweli Safehouse for ₹5,000!'
          : 'तिजोरी खुल गई! ₹5,000 के लिए चौधरी हवेली भागो!',
      );
      this.pushPopup('ESCAPE TO HAWELI!', 'amber');
    } else if (hRes.event === 'escaped') {
      this.money += CP_VAULT_HEIST.payoutCash;
      this.streetCred += CP_VAULT_HEIST.credReward;
      this.wantedLevel = 0;
      this.policeUnits.forEach((p) => {
        p.state.sirenOn = false;
        p.rig.group.visible = false;
      });
      this.customWaypoint = null;
      this.sound.playCashPickup();
      this.pushPopup(`+₹${CP_VAULT_HEIST.payoutCash} HEIST!`, 'emerald');
      this.showToast(
        this.settings.language === 'en'
          ? `HEIST COMPLETE! +₹${CP_VAULT_HEIST.payoutCash} & +${CP_VAULT_HEIST.credReward} Cred!`
          : `हाइस्ट सफल! +₹${CP_VAULT_HEIST.payoutCash} मिले!`,
      );
      this.saveCurrentProgress();
    } else if (hRes.event === 'ready') {
      this.actionVisuals.syncTerritoryColors(this.ownedTerritoryIds, true);
    }

    // Step Rival Crew AI (chase & fire telegraphed tracers)
    const armorFactor = getArmorDamageFactor(this.armorLevel);
    for (const r of this.actionVisuals.rivals) {
      if (!r.alive) continue;
      const dx = this.player.x - r.x;
      const dz = this.player.z - r.z;
      const dist = Math.hypot(dx, dz);
      r.rig.group.rotation.y = Math.atan2(-dx, -dz);

      if (dist > 6.5 && dist < 55) {
        const sp = 3.2;
        r.x += (dx / dist) * sp * dt;
        r.z += (dz / dist) * sp * dt;
        r.walkPhase += dt * 7.5;
        const swing = Math.sin(r.walkPhase) * 0.45;
        r.rig.leftLeg.rotation.x = swing;
        r.rig.rightLeg.rotation.x = -swing;
      }

      if (activeVehicle && dist < 2.6 && Math.abs(activeVehicle.speed) > 7) {
        r.hp = 0;
        r.alive = false;
        r.rig.group.visible = false;
        this.actionVisuals.spawnLoot(r.x, r.z, 350, 30);
        this.actionVisuals.spawnBurst(r.x, 1.0, r.z, 0xf97316, 6, 4.5, 0.3, 1.0);
        this.sound.playHitConfirm();
        this.pushPopup('ROADKILL +₹350', 'amber');
        continue;
      }

      r.fireCooldown -= dt;
      if (!this.externalModalOpen && dist < 32 && r.fireCooldown <= 0) {
        r.fireCooldown = 1.6 + Math.random() * 0.8;
        this.actionVisuals.spawnTracer(r.x, 1.35, r.z, this.player.x, 1.3, this.player.z, 0xef4444);
        const dmg = Math.round((activeVehicle ? 4 : 7) * armorFactor);
        this.player.health = Math.max(0, this.player.health - dmg);
        this.cameraShakeTrauma = Math.min(1, this.cameraShakeTrauma + 0.16);
        if (this.player.health <= 0) {
          this.triggerWasted();
          return;
        }
      }
    }

    // Update tracers, particles, HP bars & loot pickup
    this.actionVisuals.stepEffects(
      dt,
      this.elapsed,
      this.player.x,
      this.player.z,
      this.camera.quaternion,
      (cash, cred) => {
        this.money += cash;
        this.streetCred += cred;
        this.sound.playCashPickup();
        this.pushPopup(`+₹${cash}`, 'emerald');
      },
    );
  }

  private handleResize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
    this.bloomPass?.resolution.set(Math.max(1, Math.floor(w * 0.5)), Math.max(1, Math.floor(h * 0.5)));
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    dom.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    delete (window as unknown as Record<string, unknown>).__sdDebug;

    if (this.mpReconnectDebounce !== null) {
      window.clearTimeout(this.mpReconnectDebounce);
      this.mpReconnectDebounce = null;
    }
    this.mpClient.dispose();
    this.composer?.dispose();
    this.sound.dispose();
    this.interiors.dispose();
    this.actionVisuals.dispose();
    this.streetDetail.dispose();
    this.world.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}

export { DEFAULT_SETTINGS };
