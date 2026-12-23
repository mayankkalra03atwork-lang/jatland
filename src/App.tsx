import { useEffect, useRef, useState } from 'react';
import { BlackMarketModal } from './components/BlackMarketModal';
import { FullMapModal } from './components/FullMapModal';
import { GameHud } from './components/GameHud';
import { GarageModal } from './components/GarageModal';
import { MainMenu } from './components/MainMenu';
import { DEFAULT_SETTINGS, SouthDelhiEngine } from './game/engine';
import { ChatMessage } from './game/multiplayerProtocol';
import { loadSaveGame } from './game/saveSystem';
import { GameSettings, HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  screen: 'title',
  health: 100,
  stamina: 100,
  money: 2500,
  wantedLevel: 0,
  districtName: 'Hauz Khas Village',
  districtId: 'hauz_khas',
  inVehicle: false,
  vehicleName: 'On Foot',
  speedKmh: 0,
  timeOfDay: 17.92,
  weather: 'clear',
  missionId: 1,
  objectiveId: 'm1_cafe',
  missionTitle: 'Hauz Khas Awakening',
  objectiveLabel: 'Check in at Social Rooftop Cafe Strip',
  missionTimer: null,
  missionDistanceM: 48,
  interactPrompt: null,
  isNearChaiStall: false,
  isNearHaweli: false,
  nearbyFarmAction: null,
  selectedCrop: 'wheat',
  farmPlotsReady: 4,
  farmPlotsPlanted: 8,
  nearbyVehicleName: null,
  toastMessage: null,
  playerPos: { x: 0, z: 28 },
  playerHeading: 0,
  gpsTarget: { x: 0, z: -20 },
  gpsPath: [],
  completedMissionsCount: 0,
  totalMissionsCount: 9,
  gameOverReason: null,
  gameOverDetails: '',
  mpConnected: false,
  mpRoom: DEFAULT_SETTINGS.roomCode,
  mpPlayerCount: 1,
  mpLatencyMs: null,
  mpTransport: 'offline',
  remotePeers: [],
  activeWeapon: 'fists',
  unlockedWeapons: ['fists'],
  ammoInMag: 0,
  ammoMaxMag: 0,
  isReloading: false,
  streetCred: 0,
  rankTitle: 'Street Rookie',
  rankLevel: 1,
  ownedTerritoryIds: [],
  empireIncomePerCycle: 0,
  activeShowdownName: null,
  activeShowdownRivalsLeft: 0,
  heistPhase: 'ready',
  heistTimerSec: 0,
  nitroPct: 100,
  isNitroActive: false,
  nitroLevel: 1,
  armorLevel: 1,
  radioStation: 'off',
  hitMarkerActive: false,
  floatingPopups: [],
  cinematicCamera: false,
  showcaseMode: false,
  showcaseStep: 0,
  lastCompletedMission: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SouthDelhiEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);
  const [isMuted, setIsMuted] = useState(false);
  const [hasSaveGame, setHasSaveGame] = useState(() => loadSaveGame() !== null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [showGarage, setShowGarage] = useState(false);
  const [showBlackMarket, setShowBlackMarket] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [showTouchControls, setShowTouchControls] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get('touch') === '1') return true;
    if (params.get('touch') === '0') return false;
    const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const hasTouch = (navigator.maxTouchPoints ?? 0) > 0;
    const isNarrow = window.innerWidth <= 920;
    return coarse || (hasTouch && isNarrow);
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const autoStart = params.get('autostart') === '1';

    document.body.dataset.state = autoStart ? 'playing' : 'title';

    let engine: SouthDelhiEngine | null = null;
    try {
      engine = new SouthDelhiEngine(
        container,
        (snapshot) => setHud(snapshot),
        autoStart ? 'playing' : 'title',
        (msgs) => setChatMessages(msgs),
        () => setShowGarage((v) => !v),
        () => setShowBlackMarket((v) => !v),
      );
      engineRef.current = engine;
      setSettings(engine.getSettings());

      if (autoStart) {
        engine.startNewGame(false);
      }
    } catch (err) {
      document.body.dataset.state = 'error';
      setWebglError(
        err instanceof Error
          ? err.message
          : 'WebGL is unavailable in this browser or device.',
      );
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const anyModalOpen = (showGarage || showBlackMarket) && hud.screen === 'playing';
    engineRef.current?.setExternalModalOpen(anyModalOpen);
  }, [showGarage, showBlackMarket, hud.screen]);

  useEffect(() => {
    if (!showGarage && !showBlackMarket) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setShowGarage(false);
        setShowBlackMarket(false);
      } else if (e.code === 'KeyB' && showBlackMarket) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          e.preventDefault();
          setShowBlackMarket(false);
        }
      } else if (e.code === 'KeyG' && showGarage) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          e.preventDefault();
          setShowGarage(false);
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [showGarage, showBlackMarket]);

  const handleUpdateSettings = (partial: Partial<GameSettings>) => {
    engineRef.current?.updateSettings(partial);
    if (engineRef.current) {
      setSettings(engineRef.current.getSettings());
    }
  };

  if (webglError) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-stone-950 p-6 text-stone-100">
        <div className="max-w-md border border-amber-500/40 bg-stone-900/95 p-6 shadow-2xl">
          <h1 className="text-lg font-bold tracking-wide text-amber-400">
            South Delhi: The Capital
          </h1>
          <p className="mt-2 text-sm text-stone-300">
            Your browser could not initialize 3D WebGL graphics. Please enable hardware acceleration or switch to a WebGL-capable browser (Chrome, Edge, Firefox) and reload.
          </p>
          <p className="mt-3 border-t border-stone-800 pt-2 font-mono text-xs text-stone-400">
            {webglError}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 bg-amber-500 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-stone-950 hover:bg-amber-400"
          >
            Reload Game
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-stone-950">
      {/* Isolated WebGL Canvas Container */}
      <div
        ref={mountRef}
        data-testid="game-canvas-container"
        className="fixed inset-0 w-full h-full touch-none"
      />

      {/* Cinematic Main Menu */}
      {hud.screen === 'title' && (
        <MainMenu
          hasSaveGame={hasSaveGame}
          settings={settings}
          mpConnected={hud.mpConnected}
          mpPlayerCount={hud.mpPlayerCount}
          mpTransport={hud.mpTransport}
          onNewGame={() => {
            engineRef.current?.startNewGame();
            setHasSaveGame(loadSaveGame() !== null);
          }}
          onStartShowcase={() => {
            engineRef.current?.startShowcaseMode();
            setHasSaveGame(loadSaveGame() !== null);
          }}
          onContinue={() => {
            engineRef.current?.continueSavedGame();
          }}
          onUpdateSettings={handleUpdateSettings}
          onCreateNewRoom={() => {
            engineRef.current?.createNewRoomCode();
            if (engineRef.current) setSettings(engineRef.current.getSettings());
          }}
          onGetInviteUrl={() => engineRef.current?.getInviteUrl() ?? window.location.href}
        />
      )}

      {/* Playing / Paused / Game Over HUD */}
      {hud.screen !== 'title' && (
        <GameHud
          hud={hud}
          settings={settings}
          isMuted={isMuted}
          chatMessages={chatMessages}
          onToggleMute={() => {
            if (engineRef.current) {
              setIsMuted(engineRef.current.toggleMute());
            }
          }}
          onOpenMap={() => engineRef.current?.setScreenMode('map')}
          onOpenGarage={() => setShowGarage(true)}
          onOpenBlackMarket={() => setShowBlackMarket(true)}
          onCycleRadio={() => engineRef.current?.cycleRadioStation()}
          onSelectWeapon={(w) => engineRef.current?.selectWeapon(w)}
          onAttack={() => engineRef.current?.performWeaponAttack()}
          onSendChat={(text) => engineRef.current?.sendChatMessage(text)}
          onGetInviteUrl={() => engineRef.current?.getInviteUrl() ?? window.location.href}
          onTeleportToPeer={(peerId) => engineRef.current?.teleportToPeer(peerId)}
          onJoinRoom={(code) => {
            engineRef.current?.joinRoom(code);
            if (engineRef.current) setSettings(engineRef.current.getSettings());
          }}
          onCreateNewRoom={() => {
            engineRef.current?.createNewRoomCode();
            if (engineRef.current) setSettings(engineRef.current.getSettings());
          }}
          onPause={() => engineRef.current?.setScreenMode('paused')}
          onResume={() => engineRef.current?.setScreenMode('playing')}
          onSaveGame={() => {
            engineRef.current?.saveCurrentProgress();
            setHasSaveGame(true);
          }}
          onQuitToTitle={() => {
            engineRef.current?.saveCurrentProgress();
            setHasSaveGame(true);
            setShowGarage(false);
            setShowBlackMarket(false);
            engineRef.current?.setScreenMode('title');
          }}
          onRetryMission={() => engineRef.current?.retryCurrentMission()}
          onUpdateSettings={handleUpdateSettings}
          onToggleWeather={() => engineRef.current?.toggleWeather()}
          onCycleTime={() => engineRef.current?.cycleTimeOfDay()}
          onSummonSuv={() => engineRef.current?.spawnOrRepairSuv()}
          onTriggerHorn={() => engineRef.current?.triggerHorn()}
          onSwitchCrop={() => engineRef.current?.toggleSelectedCrop()}
          onGoToHaweli={() => engineRef.current?.goToHaweliAndKhet()}
          showTouchControls={showTouchControls}
          onToggleTouchControls={() => {
            setShowTouchControls((prev) => {
              const next = !prev;
              if (!next) {
                engineRef.current?.setTouchMove(0, 0);
                engineRef.current?.setTouchSprint(false);
                engineRef.current?.setTouchHandbrake(false);
              }
              return next;
            });
          }}
          onTouchMove={(x, y) => engineRef.current?.setTouchMove(x, y)}
          onTouchSprint={(active) => engineRef.current?.setTouchSprint(active)}
          onTouchHandbrake={(active) => engineRef.current?.setTouchHandbrake(active)}
          onTouchJump={() => engineRef.current?.triggerTouchJump()}
          onTouchInteract={() => engineRef.current?.triggerTouchInteract()}
          onTouchVehicleToggle={() => engineRef.current?.triggerTouchVehicleToggle()}
          onTouchReload={() => engineRef.current?.triggerTouchReload()}
          onCycleCamera={() => engineRef.current?.cycleCameraZoom()}
          onToggleCinematic={() => engineRef.current?.toggleCinematicCamera()}
          onShowcaseStep={(step) => engineRef.current?.setShowcaseStep(step)}
          onExitShowcase={() => engineRef.current?.stopShowcaseMode()}
          onDismissMissionComplete={() => engineRef.current?.dismissMissionComplete()}
        />
      )}

      {/* Jat Garage & Custom .GLB Studio */}
      {showGarage && hud.screen === 'playing' && (
        <GarageModal
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onSpawnVehicle={(kind) => {
            engineRef.current?.spawnVehicleByKind(kind);
            setShowGarage(false);
          }}
          onLoadAvatarGlb={(src) =>
            engineRef.current ? engineRef.current.loadCustomAvatarGlb(src) : Promise.resolve()
          }
          onLoadSuvGlb={(src) =>
            engineRef.current ? engineRef.current.loadCustomSuvGlb(src) : Promise.resolve()
          }
          onResetModels={() => engineRef.current?.resetCustomModels()}
          onClose={() => setShowGarage(false)}
        />
      )}

      {/* Black Market Armory, Upgrades, Heist & Territory Empire */}
      {showBlackMarket && hud.screen === 'playing' && (
        <BlackMarketModal
          language={settings.language}
          hud={hud}
          onBuyOrEquipWeapon={(w) => engineRef.current?.buyOrEquipWeapon(w)}
          onUpgradeNitro={() => engineRef.current?.upgradeNitro()}
          onUpgradeArmor={() => engineRef.current?.upgradeArmor()}
          onBuyMedkit={() => engineRef.current?.buyMedkit()}
          onTravelTerritory={(id) => engineRef.current?.fastTravelToTerritory(id)}
          onStartHeist={() => engineRef.current?.fastTravelToVaultHeist()}
          onClose={() => setShowBlackMarket(false)}
        />
      )}

      {/* Full-Screen 12-District Interactive Map */}
      {hud.screen === 'map' && (
        <FullMapModal
          language={settings.language}
          playerPos={hud.playerPos}
          gpsTarget={hud.gpsTarget}
          gpsPath={hud.gpsPath}
          ownedTerritoryIds={hud.ownedTerritoryIds}
          remotePeers={hud.remotePeers}
          onSetWaypoint={(pt) => engineRef.current?.setCustomWaypoint(pt)}
          onFastTravel={(districtId) => engineRef.current?.fastTravelToDistrict(districtId)}
          onFastTravelLandmark={(spotId) => engineRef.current?.fastTravelToLandmark(spotId)}
          onEnterInterior={(id) => engineRef.current?.enterInterior(id)}
          onGoToHaweli={() => engineRef.current?.goToHaweliAndKhet()}
          onTeleportToPeer={(peerId) => engineRef.current?.teleportToPeer(peerId)}
          onClose={() => engineRef.current?.setScreenMode('playing')}
        />
      )}
    </div>
  );
}
