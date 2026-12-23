import { useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Crosshair,
  Film,
  HelpCircle,
  Map as MapIcon,
  MessageSquare,
  Pause,
  Radio,
  Send,
  Share2,
  Smartphone,
  Sun,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  Wrench,
  X,
} from 'lucide-react';
import { RADIO_STATIONS, WEAPONS, WEAPON_ORDER, WeaponId } from '../game/actionSystems';
import { LANGUAGE_OPTIONS, UI_STRINGS } from '../game/i18n';
import { ChatMessage } from '../game/multiplayerProtocol';
import { GameSettings, HudSnapshot } from '../game/types';
import { Minimap } from './Minimap';
import { MobileControls } from './MobileControls';

interface GameHudProps {
  hud: HudSnapshot;
  settings: GameSettings;
  isMuted: boolean;
  chatMessages: ChatMessage[];
  onToggleMute: () => void;
  onOpenMap: () => void;
  onOpenGarage: () => void;
  onOpenBlackMarket: () => void;
  onCycleRadio: () => void;
  onSelectWeapon: (w: WeaponId) => void;
  onAttack: () => void;
  onSendChat: (text: string) => void;
  onGetInviteUrl: () => string;
  onTeleportToPeer: (peerId: string) => void;
  onJoinRoom: (roomCode: string) => void;
  onCreateNewRoom: () => void;
  onPause: () => void;
  onResume: () => void;
  onSaveGame: () => void;
  onQuitToTitle: () => void;
  onRetryMission: () => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
  onToggleWeather: () => void;
  onCycleTime: () => void;
  onSummonSuv: () => void;
  onTriggerHorn: () => void;
  onSwitchCrop: () => void;
  onGoToHaweli: () => void;
  showTouchControls: boolean;
  onToggleTouchControls: () => void;
  onTouchMove: (x: number, y: number) => void;
  onTouchSprint: (active: boolean) => void;
  onTouchHandbrake: (active: boolean) => void;
  onTouchJump: () => void;
  onTouchInteract: () => void;
  onTouchVehicleToggle: () => void;
  onTouchReload: () => void;
  onCycleCamera: () => void;
  onToggleCinematic: () => void;
  onShowcaseStep: (step: number) => void;
  onExitShowcase: () => void;
  onDismissMissionComplete: () => void;
}

const SHOWCASE_STEPS: Array<{ title: string; tip: string }> = [
  { title: '1. Main Menu', tip: 'Live South Delhi flyover behind the title menu.' },
  { title: '2. City Arrival', tip: 'Hauz Khas Village golden-hour overview.' },
  { title: '3. Walk & Explore', tip: 'Use WASD, Shift to Run, Space to Jump.' },
  { title: '4. Streets & Buildings', tip: 'Cafes, markets, street lights & reflections.' },
  { title: '5. Enter a Vehicle', tip: 'Press [F] near Thar, Gypsy, Bullet, Auto, Sedan or Hatch.' },
  { title: '6. Drive South Delhi', tip: 'Drive with WASD, Shift Nitro, Space Drift.' },
  { title: '7. Living City & Dusk', tip: 'Pedestrians, vendors, live traffic & night lights.' },
  { title: '8. Complete Mission 1', tip: 'Follow the golden beacon to earn ₹5,000!' },
  { title: '9. Full Gameplay HUD', tip: 'Map [M], Garage [G], Armory [B], Esc Pause.' },
];

function formatGameClock(hours: number): string {
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours - Math.floor(hours)) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function GameHud({
  hud,
  settings,
  isMuted,
  chatMessages,
  onToggleMute,
  onOpenMap,
  onOpenGarage,
  onOpenBlackMarket,
  onCycleRadio,
  onSelectWeapon,
  onAttack,
  onSendChat,
  onGetInviteUrl,
  onTeleportToPeer,
  onJoinRoom,
  onCreateNewRoom,
  onPause,
  onResume,
  onSaveGame,
  onQuitToTitle,
  onRetryMission,
  onUpdateSettings,
  onToggleWeather,
  onCycleTime,
  onSummonSuv,
  onTriggerHorn,
  onSwitchCrop,
  onGoToHaweli,
  showTouchControls,
  onToggleTouchControls,
  onTouchMove,
  onTouchSprint,
  onTouchHandbrake,
  onTouchJump,
  onTouchInteract,
  onTouchVehicleToggle,
  onTouchReload,
  onCycleCamera,
  onToggleCinematic,
  onShowcaseStep,
  onExitShowcase,
  onDismissMissionComplete,
}: GameHudProps) {
  const [showControls, setShowControls] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [roomDraft, setRoomDraft] = useState('');
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [showInviteUrl, setShowInviteUrl] = useState(false);
  const t = UI_STRINGS[settings.language];

  const handleSubmitChat = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatDraft.trim();
    if (!trimmed) return;
    onSendChat(trimmed);
    setChatDraft('');
  };

  const handleJoinRoomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = roomDraft.trim();
    if (!trimmed) return;
    onJoinRoom(trimmed);
    setRoomDraft('');
  };

  const handleShareInvite = async () => {
    const url = onGetInviteUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'South Delhi: The Capital',
          text: `Join my Delhi NCR room (${hud.mpRoom})!`,
          url,
        });
        return;
      } catch {
        // Fall through to clipboard copy
      }
    }
    let ok = false;
    try {
      await navigator.clipboard.writeText(url);
      ok = true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.setAttribute('readonly', 'true');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }
    if (ok) {
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 1800);
    } else {
      setShowInviteUrl(true);
    }
  };

  return (
    <>
      {/* Subtle cinema letterbox bars when Cinematic Camera [V] is active */}
      {hud.screen === 'playing' && hud.cinematicCamera && (
        <>
          <div className="fixed top-0 left-0 right-0 h-7 sm:h-9 bg-black/85 pointer-events-none z-10" />
          <div className="fixed bottom-0 left-0 right-0 h-7 sm:h-9 bg-black/85 pointer-events-none z-10" />
        </>
      )}

      {/* Active Playing HUD (Pointer-events-none root, >85% unobstructed center) */}
      {hud.screen === 'playing' && (
        <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between safe-hud-pad md:p-5">
          {/* Top Row: Left Minimap + District | Right Stats & Utility Buttons */}
          <div className="flex items-start justify-between gap-2 sm:gap-4">
            {/* Top-Left Cluster */}
            <div className="flex flex-col gap-1.5 min-w-0">
              <Minimap
                playerPos={hud.playerPos}
                playerHeading={hud.playerHeading}
                gpsTarget={hud.gpsTarget}
                gpsPath={hud.gpsPath}
                remotePeers={hud.remotePeers}
                compact={showTouchControls}
              />
              <div className="px-2 py-0.5 sm:px-3 sm:py-1 rounded-lg bg-stone-950/88 border border-white/12 text-[10px] sm:text-xs flex items-center gap-1.5 text-stone-200 max-w-[190px] sm:max-w-none truncate">
                <span className="font-semibold text-amber-400 truncate">{hud.districtName}</span>
                <span aria-hidden="true" className="text-stone-500">·</span>
                <span className="font-hud shrink-0">{formatGameClock(hud.timeOfDay)}</span>
                <span aria-hidden="true" className="hidden md:inline text-stone-500">·</span>
                <span className="hidden md:flex items-center gap-1 shrink-0">
                  {hud.weather === 'rain' ? (
                    <CloudRain className="w-3.5 h-3.5 text-sky-400" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-amber-300" />
                  )}
                  {hud.weather === 'rain' ? t.weatherRain : t.weatherClear}
                </span>
              </div>

              {/* Live Multiplayer Room Status (visible on desktop AND compact touch mode) */}
              <button
                type="button"
                tabIndex={-1}
                data-testid="mp-status-badge"
                onClick={(e) => {
                  e.currentTarget.blur();
                  setShowChat((v) => !v);
                }}
                className={`flex rounded-lg bg-stone-950/88 hover:bg-stone-900 border border-white/12 font-hud items-center text-stone-200 pointer-events-auto cursor-pointer w-fit ${
                  showTouchControls
                    ? 'px-2 py-0.5 text-[10px] gap-1.5'
                    : 'px-3 py-1 text-[11px] gap-2'
                }`}
              >
                <Wifi
                  className={`w-3 h-3 shrink-0 ${
                    hud.mpConnected
                      ? hud.mpTransport === 'relay'
                        ? 'text-sky-400'
                        : 'text-emerald-400'
                      : 'text-stone-500'
                  }`}
                />
                <span
                  className={
                    hud.mpConnected
                      ? hud.mpTransport === 'relay'
                        ? 'text-sky-300 font-bold'
                        : 'text-emerald-300 font-bold'
                      : 'text-stone-400'
                  }
                >
                  {hud.mpRoom}
                </span>
                {hud.mpConnected && (
                  <span className="text-[8px] sm:text-[9px] px-1 rounded bg-white/10 text-stone-300 uppercase">
                    {hud.mpTransport === 'relay' ? 'CLOUD' : 'WS'}
                  </span>
                )}
                <span aria-hidden="true" className="text-stone-600">·</span>
                <span className="flex items-center gap-0.5 text-amber-300 font-bold">
                  <Users className="w-3 h-3" />
                  {hud.mpPlayerCount}
                </span>
                {!showTouchControls && hud.mpLatencyMs !== null && (
                  <>
                    <span aria-hidden="true" className="text-stone-600">·</span>
                    <span className="text-stone-400">{hud.mpLatencyMs}ms</span>
                  </>
                )}
              </button>

              {/* Compact Mission Objective when Touch Controls occupy bottom corners */}
              {showTouchControls && (
                <div className="px-2 py-1 rounded-lg bg-stone-950/85 border border-white/12 max-w-[195px] sm:max-w-[230px]">
                  <div className="text-[9px] uppercase tracking-wider text-amber-400 font-semibold truncate flex items-center justify-between gap-2">
                    <span>
                      {t.missionPrefix} {Math.min(hud.completedMissionsCount + 1, hud.totalMissionsCount)}/{hud.totalMissionsCount}
                    </span>
                    {hud.missionTimer !== null ? (
                      <span className="font-hud text-red-400 font-bold">
                        {Math.ceil(hud.missionTimer)}s
                      </span>
                    ) : (
                      hud.missionDistanceM !== null && (
                        <span className="font-hud text-stone-300">{hud.missionDistanceM}m</span>
                      )
                    )}
                  </div>
                  <div className="text-[10px] font-medium text-white leading-tight truncate">
                    {hud.objectiveLabel}
                  </div>
                </div>
              )}
            </div>

            {/* Top-Right Cluster: Money, Health, Wanted Stars, Utility Buttons */}
            <div className="flex flex-col items-end gap-1.5 sm:gap-2 min-w-0">
              <div className="flex items-center gap-2 sm:gap-3 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-stone-950/88 border border-white/12">
                <div className="text-right">
                  <div className="hidden sm:block text-[10px] uppercase tracking-wider text-stone-400">
                    Lv.{hud.rankLevel} {hud.rankTitle} · {hud.ownedTerritoryIds.length}/6 TURFS
                  </div>
                  <div className="font-hud text-base sm:text-xl font-bold text-emerald-400 leading-tight">
                    ₹{hud.money.toLocaleString()}
                  </div>
                </div>
                <div className="w-px h-6 sm:h-7 bg-white/10" />
                <div className="w-16 sm:w-28">
                  <div className="flex justify-between text-[9px] sm:text-[10px] uppercase tracking-wider text-stone-400 mb-0.5 sm:mb-1">
                    <span className="hidden sm:inline">{t.health}</span>
                    <span className="sm:hidden">HP</span>
                    <span className="font-hud text-stone-200">{hud.health}%</span>
                  </div>
                  <div className="h-1.5 sm:h-2 rounded-full bg-stone-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-150"
                      style={{ width: `${hud.health}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Wanted Level Stars */}
              {hud.wantedLevel > 0 && (
                <div
                  className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-lg bg-red-950/90 border border-red-500/40 text-[10px] sm:text-xs font-hud font-bold text-red-200 tracking-widest"
                  aria-label={`Wanted level ${hud.wantedLevel} stars`}
                >
                  {'★'.repeat(hud.wantedLevel)}
                  {'☆'.repeat(5 - hud.wantedLevel)} {t.wantedLabel}
                </div>
              )}

              {/* Compact Unified Utility Toolbar */}
              <div className="flex items-center p-0.5 sm:p-1 rounded-xl bg-stone-950/90 border border-white/12 shadow-lg pointer-events-auto max-w-[66vw] sm:max-w-none overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleTouchControls();
                  }}
                  aria-label="Toggle Touch Controls"
                  data-testid="toggle-touch-btn"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    showTouchControls
                      ? 'bg-amber-500 text-stone-950'
                      : 'hover:bg-white/10 text-stone-200'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                </button>
                <div className="w-px h-4 bg-white/10 mx-0.5 shrink-0" />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setShowChat((v) => !v);
                  }}
                  aria-label="Toggle Multiplayer Friends and Chat"
                  data-testid="toggle-chat-btn"
                  className={`relative p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 flex items-center gap-1 ${
                    showChat
                      ? 'bg-amber-500 text-stone-950'
                      : 'hover:bg-white/10 text-stone-200'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  {hud.mpPlayerCount > 1 && (
                    <span
                      className={`font-hud text-[10px] font-bold leading-none ${
                        showChat ? 'text-stone-950' : 'text-cyan-300'
                      }`}
                    >
                      {hud.mpPlayerCount}
                    </span>
                  )}
                </button>
                <div className="w-px h-4 bg-white/10 mx-0.5 shrink-0" />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenBlackMarket();
                  }}
                  aria-label="Open Black Market and Territories"
                  data-testid="open-black-market-btn"
                  className="px-2 sm:px-2.5 py-1.5 rounded-lg hover:bg-amber-500/20 text-amber-200 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer shrink-0"
                >
                  <Crosshair className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden md:inline">Armory [B]</span>
                </button>
                <div className="w-px h-4 bg-white/10 mx-0.5 shrink-0" />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onCycleRadio();
                  }}
                  aria-label="Cycle Radio Station"
                  data-testid="cycle-radio-btn"
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-hud font-bold flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    hud.radioStation !== 'off'
                      ? 'bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
                      : 'hover:bg-white/10 text-stone-300'
                  }`}
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {RADIO_STATIONS.find((s) => s.id === hud.radioStation)?.label.replace('RADIO ', '') ?? 'OFF'}
                  </span>
                </button>
                <div className="w-px h-4 bg-white/10 mx-0.5 shrink-0" />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenGarage();
                  }}
                  aria-label={t.garageBtn}
                  data-testid="open-garage-btn"
                  className="px-2 sm:px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-stone-200 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer shrink-0"
                >
                  <Wrench className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden md:inline">{t.garageBtn}</span>
                </button>
                <div className="w-px h-4 bg-white/10 mx-0.5 shrink-0" />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenMap();
                  }}
                  aria-label={t.mapTitle}
                  className="px-2 sm:px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-stone-200 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer shrink-0"
                >
                  <MapIcon className="w-3.5 h-3.5 text-sky-400" />
                  <span className="hidden md:inline">{t.mapBtn}</span>
                </button>
                <div className="w-px h-4 bg-white/10 mx-0.5 shrink-0" />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleMute();
                  }}
                  aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-stone-200 transition-colors cursor-pointer shrink-0"
                >
                  {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setShowControls((v) => !v);
                  }}
                  aria-label={t.controlsTitle}
                  className="hidden sm:flex p-1.5 rounded-lg hover:bg-white/10 text-stone-200 transition-colors cursor-pointer shrink-0"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleCinematic();
                  }}
                  aria-label="Toggle Cinematic Camera"
                  data-testid="toggle-cine-btn"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
                    hud.cinematicCamera
                      ? 'bg-sky-500 text-stone-950'
                      : 'hover:bg-white/10 text-stone-200'
                  }`}
                >
                  <Film className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onPause();
                  }}
                  aria-label={t.pausedTitle}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-stone-200 transition-colors cursor-pointer shrink-0"
                >
                  <Pause className="w-4 h-4" />
                </button>
              </div>

              {/* Compact Weapon Slots & Speedometer tucked under top-right toolbar when Touch Controls are active */}
              {showTouchControls && (
                <div className="flex items-center gap-1.5 pointer-events-auto">
                  <div className="px-2 py-1 rounded-lg bg-stone-950/85 border border-white/12 flex items-center gap-1">
                    {WEAPON_ORDER.map((wId) => {
                      const w = WEAPONS[wId];
                      const unlocked = hud.unlockedWeapons.includes(wId);
                      const active = hud.activeWeapon === wId;
                      return (
                        <button
                          key={wId}
                          type="button"
                          tabIndex={-1}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            if (unlocked) onSelectWeapon(wId);
                            else onOpenBlackMarket();
                          }}
                          className={`touch-control w-6 h-6 rounded text-[10px] font-hud font-bold border ${
                            active
                              ? 'bg-amber-500 text-stone-950 border-amber-300'
                              : unlocked
                                ? 'bg-stone-900 text-stone-200 border-white/12'
                                : 'bg-stone-950 text-stone-500 border-white/5'
                          }`}
                        >
                          {w.slot}
                        </button>
                      );
                    })}
                    {hud.ammoMaxMag > 0 && (
                      <span className="ml-1 font-hud text-[10px] text-amber-200">
                        {hud.isReloading ? 'RLD' : `${hud.ammoInMag}/${hud.ammoMaxMag}`}
                      </span>
                    )}
                  </div>
                  {hud.inVehicle && (
                    <div className="px-2.5 py-1 rounded-lg bg-stone-950/88 border border-white/12 flex items-baseline gap-1">
                      <span className="font-hud text-sm font-bold text-white">{hud.speedKmh}</span>
                      <span className="font-hud text-[9px] text-amber-400">KM/H</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Center-Top Toast on Desktop | Bottom-Center Clear Lane on Touch Mode */}
          {hud.toastMessage && !(showTouchControls && showChat) && (
            <div
              className={
                showTouchControls
                  ? 'fixed bottom-4 left-1/2 -translate-x-1/2 px-3 py-1.5 rounded-lg bg-stone-950/92 border border-amber-500/40 text-[11px] font-medium text-amber-100 shadow-lg max-w-[44vw] sm:max-w-sm text-center z-20 hidden sm:block'
                  : `fixed ${hud.showcaseMode ? 'bottom-5' : 'top-5'} left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl bg-stone-950/92 border border-amber-500/40 text-xs sm:text-sm font-medium text-amber-100 shadow-lg max-w-md text-center z-20`
              }
            >
              {hud.toastMessage}
            </div>
          )}
          {hud.toastMessage && showTouchControls && !showChat && (
            <div className="sm:hidden fixed top-[178px] left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg bg-stone-950/90 border border-amber-500/40 text-[11px] font-medium text-amber-100 shadow-lg max-w-[88vw] text-center z-20">
              {hud.toastMessage}
            </div>
          )}

          {/* Celebratory Mission Completed Card */}
          {hud.lastCompletedMission && (
            <div
              data-testid="mission-complete-card"
              className="fixed top-20 left-1/2 -translate-x-1/2 z-30 pointer-events-auto w-[min(340px,90vw)] rounded-2xl bg-stone-950/95 border border-emerald-400/50 p-4 text-center shadow-2xl space-y-2"
            >
              <div className="flex items-center justify-center gap-1.5 text-emerald-400 text-xs font-hud font-bold uppercase tracking-widest">
                <Trophy className="w-4 h-4" />
                <span>Mission Completed!</span>
              </div>
              <div className="font-display text-lg font-extrabold text-white">
                {hud.lastCompletedMission.title}
              </div>
              <div className="font-hud text-xl font-bold text-amber-400">
                +₹{hud.lastCompletedMission.rewardMoney.toLocaleString()}
              </div>
              {hud.lastCompletedMission.nextTitle && (
                <div className="text-[11px] text-stone-300">
                  Next: {hud.lastCompletedMission.nextTitle}
                </div>
              )}
              <button
                type="button"
                onClick={onDismissMissionComplete}
                className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold text-xs cursor-pointer"
              >
                Continue
              </button>
            </div>
          )}

          {/* Interactive 9-Step Gameplay Showcase Guide Strip */}
          {hud.showcaseMode && (() => {
            const idx = Math.max(0, Math.min(SHOWCASE_STEPS.length - 1, hud.showcaseStep ?? 1));
            const cur = SHOWCASE_STEPS[idx];
            return (
              <div
                data-testid="showcase-guide-bar"
                className="fixed top-3 left-1/2 -translate-x-1/2 z-30 pointer-events-auto flex items-center gap-2 sm:gap-3 px-3 py-1.5 rounded-xl bg-stone-950/94 border border-sky-400/45 shadow-xl max-w-[92vw]"
              >
                <button
                  type="button"
                  disabled={idx <= 1}
                  onClick={() => onShowcaseStep(idx - 1)}
                  aria-label="Previous Showcase Step"
                  className="p-1 rounded bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-stone-200 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <div className="min-w-0 text-center">
                  <div className="font-hud text-[11px] font-bold text-sky-300 truncate">
                    SHOWCASE · {cur.title}
                  </div>
                  <div className="text-[10px] text-stone-300 hidden sm:block truncate max-w-[260px]">
                    {cur.tip}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={idx >= 8}
                  onClick={() => onShowcaseStep(idx + 1)}
                  aria-label="Next Showcase Step"
                  className="p-1 rounded bg-stone-900 hover:bg-stone-800 disabled:opacity-40 text-stone-200 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onExitShowcase}
                  className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-[10px] font-semibold text-stone-200 cursor-pointer"
                >
                  Exit
                </button>
              </div>
            );
          })()}

          {(hud.activeShowdownName || hud.heistPhase === 'cracking' || hud.heistPhase === 'escape') && (
            <div className="fixed top-[72px] left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg bg-red-950/92 border border-red-400/50 text-xs font-hud font-bold uppercase tracking-wider text-red-100 shadow-lg">
              {hud.heistPhase === 'cracking'
                ? `VAULT CRACKING · ${Math.ceil(hud.heistTimerSec)}s`
                : hud.heistPhase === 'escape'
                  ? 'ESCAPE TO CHOUDHARY HAWELI (₹5,000)'
                  : `${hud.activeShowdownName} · RIVALS LEFT: ${hud.activeShowdownRivalsLeft}`}
            </div>
          )}

          {/* Subtle Center Aim Reticle & Hit-Marker */}
          {!hud.inVehicle && (
            <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none">
              <div
                className={`w-2.5 h-2.5 rounded-full border transition-transform duration-75 ${
                  hud.hitMarkerActive
                    ? 'scale-150 border-red-400 bg-red-400/50'
                    : 'border-white/55 bg-white/15'
                }`}
              />
            </div>
          )}

          {/* Floating Combat / Cash Popups */}
          {hud.floatingPopups.length > 0 && (
            <div className="fixed top-[42%] left-1/2 translate-x-6 flex flex-col gap-0.5 pointer-events-none">
              {hud.floatingPopups.map((p) => (
                <div
                  key={p.id}
                  className={`font-hud text-xs font-bold drop-shadow ${
                    p.color === 'emerald'
                      ? 'text-emerald-300'
                      : p.color === 'red'
                        ? 'text-rose-400'
                        : p.color === 'sky'
                          ? 'text-sky-300'
                          : 'text-amber-300'
                  }`}
                >
                  {p.text}
                </div>
              ))}
            </div>
          )}

          {/* Bottom Row: Left Mission Card (+ Collapsible Chat) | Center Interact Prompt | Right Speedometer */}
          <div className="flex items-end justify-between gap-4">
            {/* Bottom-Left Column */}
            <div className="flex flex-col gap-2 max-w-sm">
              {showChat && (
                <div
                  data-testid="mp-chat-drawer"
                  className={
                    showTouchControls
                      ? 'fixed bottom-2 left-2 z-30 w-[min(320px,90vw)] max-h-[calc(100dvh-150px)] overflow-y-auto rounded-xl bg-stone-950/95 border border-white/15 p-2.5 space-y-1.5 pointer-events-auto shadow-2xl'
                      : 'w-[min(320px,88vw)] max-h-[calc(100dvh-180px)] overflow-y-auto rounded-xl bg-stone-950/94 border border-white/15 p-3 space-y-2 pointer-events-auto shadow-2xl'
                  }
                >
                  {/* Room Header + Invite Share */}
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/10">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-hud font-bold text-amber-300 truncate">
                        <Wifi
                          className={`w-3 h-3 shrink-0 ${
                            hud.mpConnected
                              ? hud.mpTransport === 'relay'
                                ? 'text-sky-400'
                                : 'text-emerald-400'
                              : 'text-stone-500'
                          }`}
                        />
                        <span className="truncate">{hud.mpRoom}</span>
                        <span className="text-[9px] px-1 rounded bg-white/10 text-stone-300 uppercase shrink-0">
                          {hud.mpConnected ? (hud.mpTransport === 'relay' ? 'CLOUD' : 'WS') : 'OFF'}
                        </span>
                      </div>
                      <div className="text-[10px] text-stone-400">
                        {hud.mpPlayerCount} {hud.mpPlayerCount === 1 ? 'player online' : 'players online'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="hud-share-invite-btn"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          void handleShareInvite();
                        }}
                        className="px-2 py-1 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-[10px] font-bold text-sky-200 flex items-center gap-1 cursor-pointer"
                      >
                        {copiedInvite ? <Check className="w-3 h-3 text-emerald-400" /> : <Share2 className="w-3 h-3" />}
                        <span>{copiedInvite ? 'Copied' : 'Invite'}</span>
                      </button>
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-label="Close multiplayer drawer"
                        onClick={() => setShowChat(false)}
                        className="p-1 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Selectable Invite URL fallback if clipboard/share blocked */}
                  {showInviteUrl && (
                    <input
                      type="text"
                      readOnly
                      value={onGetInviteUrl()}
                      onFocus={(e) => e.currentTarget.select()}
                      className="w-full px-2 py-1 rounded bg-stone-900 border border-sky-400/40 text-[10px] font-mono text-sky-200"
                    />
                  )}

                  {/* Quick In-Game Room Switcher */}
                  <form onSubmit={handleJoinRoomSubmit} className="flex gap-1 pb-1.5 border-b border-white/10">
                    <input
                      type="text"
                      maxLength={20}
                      value={roomDraft}
                      onChange={(e) => setRoomDraft(e.target.value.toUpperCase())}
                      placeholder="Room code..."
                      data-testid="hud-room-input"
                      className="flex-1 min-w-0 px-2 py-1 rounded bg-stone-900 border border-white/12 text-[10px] font-hud text-amber-300 placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      data-testid="hud-room-join-btn"
                      className="px-2 py-1 rounded bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/35 text-[10px] font-bold text-emerald-200 cursor-pointer"
                    >
                      Join
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onCreateNewRoom();
                        setRoomDraft('');
                      }}
                      className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 border border-white/12 text-[10px] font-semibold text-stone-200 cursor-pointer"
                    >
                      New
                    </button>
                  </form>

                  {/* Online Friends List with Teleport */}
                  {hud.remotePeers.length > 0 && (
                    <div className="max-h-24 overflow-y-auto space-y-1 pr-0.5 border-b border-white/10 pb-1.5">
                      {hud.remotePeers.map((peer) => {
                        const distM = Math.round(
                          Math.hypot(peer.x - hud.playerPos.x, peer.z - hud.playerPos.z),
                        );
                        return (
                          <div
                            key={peer.id}
                            className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-cyan-950/35 border border-cyan-500/25 text-[11px]"
                          >
                            <div className="min-w-0 truncate">
                              <span className="font-semibold text-cyan-200">{peer.name}</span>
                              <span className="text-stone-400 font-hud text-[10px] ml-1.5">
                                {distM}m{peer.inVehicle ? ' · Car' : ''}
                              </span>
                            </div>
                            <button
                              type="button"
                              tabIndex={-1}
                              data-testid={`tp-peer-${peer.id}`}
                              onClick={() => {
                                onTeleportToPeer(peer.id);
                                setShowChat(false);
                              }}
                              className="px-2 py-0.5 rounded bg-cyan-500 hover:bg-cyan-400 text-stone-950 font-bold text-[10px] cursor-pointer shrink-0"
                            >
                              Go
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="max-h-28 overflow-y-auto space-y-1 text-xs pr-1">
                    {chatMessages.length === 0 ? (
                      <div className="text-stone-500 italic">{t.chatPlaceholder}</div>
                    ) : (
                      chatMessages.slice(-6).map((msg) => (
                        <div key={msg.id} className="leading-snug break-words">
                          <span className="font-bold text-amber-400">{msg.playerName}: </span>
                          <span className="text-stone-200">{msg.text}</span>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Quick Haryanvi/Hindi/English Callouts */}
                  <div className="flex flex-wrap gap-1">
                    {t.quickChats.map((qc) => (
                      <button
                        key={qc}
                        type="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onSendChat(qc);
                        }}
                        className="px-2 py-0.5 rounded bg-stone-800 hover:bg-stone-700 text-[10px] text-amber-200 border border-white/10 cursor-pointer"
                      >
                        {qc}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleSubmitChat} className="flex gap-1.5">
                    <input
                      type="text"
                      maxLength={140}
                      value={chatDraft}
                      onChange={(e) => setChatDraft(e.target.value)}
                      placeholder={t.chatPlaceholder}
                      className="flex-1 px-2.5 py-1 rounded-lg bg-stone-900 border border-white/12 text-xs text-white placeholder:text-stone-500 focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      aria-label={t.sendBtn}
                      className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                    >
                      <Send className="w-3 h-3" />
                    </button>
                  </form>
                </div>
              )}

              {/* Contextual Jat Ki Haweli & Khet Farm Strip (only visible near compound) */}
              {hud.isNearHaweli && (
                <div
                  data-testid="haweli-khet-card"
                  className="px-3.5 py-2.5 rounded-xl bg-stone-950/90 border border-emerald-500/35 flex items-center justify-between gap-3 pointer-events-auto"
                >
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                      {t.haweliName}
                    </div>
                    <div className="text-xs text-stone-300 mt-0.5 font-hud">
                      {hud.farmPlotsPlanted}/12 · {hud.farmPlotsReady} Ready
                    </div>
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSwitchCrop();
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-xs font-semibold text-emerald-200 cursor-pointer"
                  >
                    [K] {hud.selectedCrop === 'wheat' ? t.cropWheat : t.cropCorn}
                  </button>
                </div>
              )}

              {/* Bottom-Left Mission Objective (desktop only — relocated top-left on touch mode) */}
              {!showTouchControls && (
                <div className="px-4 py-3 rounded-xl bg-stone-950/88 border border-white/12">
                  <div className="flex items-center justify-between gap-3 text-[11px] uppercase tracking-wider text-amber-400 font-semibold">
                    <span>
                      {t.missionPrefix} {Math.min(hud.completedMissionsCount + 1, hud.totalMissionsCount)}/{hud.totalMissionsCount} · {hud.missionTitle}
                    </span>
                    {hud.missionTimer !== null && (
                      <span className="font-hud text-red-400 font-bold">
                        {Math.ceil(hud.missionTimer)}s
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-medium text-white mt-1">{hud.objectiveLabel}</div>
                  {hud.missionDistanceM !== null && (
                    <div className="text-xs text-stone-400 font-hud mt-1">
                      {t.gpsTarget}: {hud.missionDistanceM} m
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Center-Bottom Context Prompt (desktop only — touch shows compact USE button) */}
            {hud.interactPrompt && !showTouchControls && (
              <div className="px-4 py-2 rounded-xl bg-amber-500 text-stone-950 font-display font-bold text-sm shadow-lg">
                {hud.interactPrompt}
              </div>
            )}

            {/* Bottom-Right Speedometer, Nitro Bar & Weapon Loadout (desktop only — relocated top-right on touch mode) */}
            {!showTouchControls && (
              <div className="flex flex-col items-end gap-2">
              <div className="px-3 py-2 rounded-xl bg-stone-950/88 border border-white/12 flex items-center gap-2 pointer-events-auto">
                <div className="flex gap-1">
                  {WEAPON_ORDER.map((wId) => {
                    const w = WEAPONS[wId];
                    const unlocked = hud.unlockedWeapons.includes(wId);
                    const active = hud.activeWeapon === wId;
                    return (
                      <button
                        key={wId}
                        type="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          if (unlocked) onSelectWeapon(wId);
                          else onOpenBlackMarket();
                        }}
                        className={`px-2 py-1 rounded text-[10px] font-hud font-bold border cursor-pointer ${
                          active
                            ? 'bg-amber-500 text-stone-950 border-amber-300'
                            : unlocked
                              ? 'bg-stone-900 text-stone-200 border-white/12 hover:bg-stone-800'
                              : 'bg-stone-950 text-stone-500 border-white/5'
                        }`}
                      >
                        {w.slot}
                      </button>
                    );
                  })}
                </div>
                <div className="text-right min-w-[76px]">
                  <div className="text-[10px] font-semibold text-amber-300 truncate">
                    {WEAPONS[hud.activeWeapon].nameEn}
                  </div>
                  <div className="font-hud text-[11px] text-stone-300">
                    {hud.isReloading
                      ? 'RELOAD'
                      : hud.ammoMaxMag > 0
                        ? `${hud.ammoInMag}/${hud.ammoMaxMag}`
                        : 'MELEE'}
                  </div>
                </div>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onAttack();
                  }}
                  aria-label="Attack or Fire"
                  className="px-2 py-1 rounded bg-rose-600/80 hover:bg-rose-500 text-[10px] font-bold text-white cursor-pointer"
                >
                  FIRE [J]
                </button>
              </div>

              <div className="px-4 py-3 rounded-xl bg-stone-950/88 border border-white/12 text-right min-w-[168px]">
                <div className="text-[11px] text-stone-400 truncate max-w-[180px]">
                  {hud.vehicleName}
                </div>
                <div className="flex items-baseline justify-end gap-1.5 mt-0.5">
                  <span className="font-hud text-3xl font-bold text-white">{hud.speedKmh}</span>
                  <span className="font-hud text-xs text-amber-400">KM/H</span>
                </div>
                {hud.inVehicle && (
                  <>
                    <div className="mt-1.5">
                      <div className="flex justify-between text-[9px] font-hud uppercase tracking-wider text-sky-300 mb-0.5">
                        <span>{hud.isNitroActive ? 'NITRO!' : 'NITRO [SHIFT]'}</span>
                        <span>{hud.nitroPct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-stone-800 overflow-hidden">
                        <div
                          className={`h-full transition-all duration-100 ${
                            hud.isNitroActive ? 'bg-orange-400' : 'bg-sky-400'
                          }`}
                          style={{ width: `${hud.nitroPct}%` }}
                        />
                      </div>
                    </div>
                    <div className="mt-1 flex items-center justify-end gap-2 pointer-events-auto">
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onTriggerHorn();
                        }}
                        className="text-[11px] text-stone-300 hover:text-amber-300 underline cursor-pointer"
                      >
                        {t.hornBtn}
                      </button>
                      <span className="text-stone-600">·</span>
                      <span className="text-[11px] text-stone-400">{t.exitHint}</span>
                    </div>
                  </>
                )}
              </div>
            </div>
            )}
          </div>

          {/* Mobile Virtual Joystick & Action Buttons */}
          {showTouchControls && !showChat && !showControls && (
            <MobileControls
              inVehicle={hud.inVehicle}
              nearbyVehicleName={hud.nearbyVehicleName}
              interactPrompt={hud.interactPrompt}
              ammoMaxMag={hud.ammoMaxMag}
              ammoInMag={hud.ammoInMag}
              isReloading={hud.isReloading}
              isNitroActive={hud.isNitroActive}
              nitroPct={hud.nitroPct}
              onMove={onTouchMove}
              onSprint={onTouchSprint}
              onHandbrake={onTouchHandbrake}
              onJump={onTouchJump}
              onAttack={onAttack}
              onInteract={onTouchInteract}
              onToggleVehicle={onTouchVehicleToggle}
              onHorn={onTriggerHorn}
              onReload={onTouchReload}
              onCycleCamera={onCycleCamera}
            />
          )}

          {/* Controls Tutorial Overlay */}
          {showControls && (
            <div className="fixed inset-0 z-30 flex items-center justify-center bg-stone-950/80 pointer-events-auto p-4">
              <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-stone-900 border border-white/15 p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold text-white">{t.controlsTitle}</h2>
                  <button
                    type="button"
                    onClick={() => setShowControls(false)}
                    className="text-xs font-semibold text-amber-400 cursor-pointer"
                  >
                    {t.close}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {[
                    ['W A S D', 'Walk / Drive'],
                    ['Shift', 'Sprint / Nitro Boost'],
                    ['Space', 'Jump / Handbrake Drift'],
                    ['F', 'Enter / Exit Vehicle'],
                    ['E', 'Interact / Refuel / Interiors'],
                    ['LMB / J', 'Attack / Fire Weapon'],
                    ['1–4 / R', 'Switch Weapon / Reload'],
                    ['B', 'Black Market & Turfs'],
                    ['Q', 'Cycle Desi Radio'],
                    ['K', 'Switch Wheat / Corn'],
                    ['H', 'Horn'],
                    ['M / G', `${t.mapBtn} / ${t.garageBtn}`],
                    ['C / V', 'Camera Zoom / Cinematic Mode'],
                    ['T / U', `${t.cycleTime} / ${t.weatherLabel}`],
                    ['Esc / P', t.pausedTitle],
                  ].map(([k, desc]) => (
                    <div key={k} className="p-2 rounded-lg bg-stone-950 border border-white/10">
                      <div className="font-hud font-bold text-amber-400">{k}</div>
                      <div className="text-stone-300 mt-0.5">{desc}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Pause Modal */}
      {hud.screen === 'paused' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-stone-950/85 p-4 pointer-events-auto"
          role="dialog"
          aria-label={t.pausedTitle}
        >
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl bg-stone-900 border border-white/15 p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">{t.pausedTitle}</h2>
              <p className="text-xs text-stone-400 mt-1">
                {hud.districtName} · {hud.completedMissionsCount}/{hud.totalMissionsCount} {t.missionPrefix}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onResume}
                className="col-span-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-display font-bold text-sm cursor-pointer"
              >
                {t.resumeGame}
              </button>
              <button
                type="button"
                onClick={onSaveGame}
                className="py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white text-xs font-semibold border border-white/10 cursor-pointer"
              >
                {t.saveProgress}
              </button>
              <button
                type="button"
                onClick={onSummonSuv}
                className="py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white text-xs font-semibold border border-white/10 cursor-pointer"
              >
                {t.callSuv}
              </button>
              <button
                type="button"
                onClick={onGoToHaweli}
                className="col-span-2 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold border border-emerald-400/30 cursor-pointer"
              >
                {t.gpsHaweliBtn} ({t.haweliName})
              </button>
              <button
                type="button"
                onClick={onCycleTime}
                className="py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white text-xs font-semibold border border-white/10 cursor-pointer"
              >
                {t.cycleTime} ({formatGameClock(hud.timeOfDay)})
              </button>
              <button
                type="button"
                onClick={onToggleWeather}
                className="py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white text-xs font-semibold border border-white/10 cursor-pointer"
              >
                {t.weatherLabel}: {hud.weather === 'rain' ? t.weatherRain : t.weatherClear}
              </button>
            </div>

            {/* Language, Graphics & Audio Quick Settings */}
            <div className="pt-2 border-t border-white/10 space-y-3">
              <div>
                <div className="text-xs text-stone-400 mb-1.5">{t.languageLabel}</div>
                <div className="grid grid-cols-3 gap-2">
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => onUpdateSettings({ language: lang.id })}
                      className={`py-1.5 rounded-lg text-xs font-bold whitespace-nowrap border cursor-pointer ${
                        settings.language === lang.id
                          ? 'bg-amber-500 text-stone-950 border-amber-400'
                          : 'bg-stone-950 text-stone-300 border-white/10'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs text-stone-400 mb-1.5">{t.graphicsPreset}</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['low', 'medium', 'high'] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onUpdateSettings({ graphics: preset })}
                      className={`py-1.5 rounded-lg text-xs font-bold uppercase border cursor-pointer ${
                        settings.graphics === preset
                          ? 'bg-amber-500 text-stone-950 border-amber-400'
                          : 'bg-stone-950 text-stone-300 border-white/10'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="pause-master-vol" className="flex justify-between text-xs text-stone-300 mb-1">
                  <span>{t.masterVolume}</span>
                  <span className="font-hud">{Math.round(settings.masterVolume * 100)}%</span>
                </label>
                <input
                  id="pause-master-vol"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) => onUpdateSettings({ masterVolume: parseFloat(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onQuitToTitle}
              className="w-full py-2.5 rounded-xl bg-stone-950 hover:bg-stone-800 text-stone-300 text-xs font-semibold border border-white/10 cursor-pointer"
            >
              {t.returnMainMenu}
            </button>
          </div>
        </div>
      )}

      {/* Game Over / Mission Failed / Story Complete Modal */}
      {hud.screen === 'gameover' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-stone-950/90 p-4 pointer-events-auto"
          role="dialog"
          aria-label="Mission Status"
        >
          <div className="w-full max-w-md rounded-2xl bg-stone-900 border border-white/15 p-6 space-y-4 text-center">
            <h2
              className={`font-display text-3xl font-extrabold ${
                hud.gameOverReason === 'wasted'
                  ? 'text-rose-500 tracking-wider'
                  : hud.gameOverReason === 'busted'
                    ? 'text-sky-400 tracking-wider'
                    : hud.gameOverReason === 'story_complete'
                      ? 'text-amber-400'
                      : 'text-white'
              }`}
            >
              {hud.gameOverReason === 'story_complete'
                ? t.storyCompleteTitle
                : hud.gameOverReason === 'wasted'
                  ? settings.language === 'en'
                    ? 'WASTED'
                    : 'गया काम से! (WASTED)'
                  : hud.gameOverReason === 'busted'
                    ? t.bustedTitle
                    : t.missionFailedTitle}
            </h2>
            <p className="text-sm text-stone-300">{hud.gameOverDetails}</p>
            <div className="grid grid-cols-2 gap-3 py-2">
              <div className="p-3 rounded-xl bg-stone-950 border border-white/10">
                <div className="text-[11px] uppercase text-stone-400">{t.cash}</div>
                <div className="font-hud text-lg font-bold text-emerald-400">
                  ₹{hud.money.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-stone-950 border border-white/10">
                <div className="text-[11px] uppercase text-stone-400">{t.missionPrefix}</div>
                <div className="font-hud text-lg font-bold text-amber-400">
                  {hud.completedMissionsCount} / {hud.totalMissionsCount}
                </div>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                data-start="true"
                onClick={onRetryMission}
                className="flex-1 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-display font-bold text-sm cursor-pointer"
              >
                {hud.gameOverReason === 'story_complete' ? t.freeRoam : t.retryMission}
              </button>
              <button
                type="button"
                onClick={onQuitToTitle}
                className="flex-1 py-3 rounded-xl bg-stone-800 hover:bg-stone-700 text-white font-semibold text-sm cursor-pointer"
              >
                {t.returnMainMenu}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
