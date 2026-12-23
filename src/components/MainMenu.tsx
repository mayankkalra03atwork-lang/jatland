import { useEffect, useState } from 'react';
import { Users, Wifi } from 'lucide-react';
import { LANGUAGE_OPTIONS, UI_STRINGS } from '../game/i18n';
import { RoomSummary } from '../game/multiplayerProtocol';
import { GameSettings } from '../game/types';

interface MainMenuProps {
  hasSaveGame: boolean;
  settings: GameSettings;
  mpConnected: boolean;
  mpPlayerCount: number;
  onNewGame: () => void;
  onContinue: () => void;
  onUpdateSettings: (partial: Partial<GameSettings>) => void;
}

export function MainMenu({
  hasSaveGame,
  settings,
  mpConnected,
  mpPlayerCount,
  onNewGame,
  onContinue,
  onUpdateSettings,
}: MainMenuProps) {
  const [subPanel, setSubPanel] = useState<'none' | 'settings' | 'credits'>('none');
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const t = UI_STRINGS[settings.language];

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      /\.netlify\.(app|live)$/i.test(window.location.hostname)
    ) {
      return;
    }
    let active = true;
    fetch('/api/rooms')
      .then((res) => (res.ok ? res.json() : { rooms: [] }))
      .then((data: { rooms?: RoomSummary[] }) => {
        if (active && Array.isArray(data.rooms)) {
          setRooms(data.rooms);
        }
      })
      .catch(() => {
        // Offline single-player fallback remains usable
      });
    return () => {
      active = false;
    };
  }, []);

  const totalOnline = rooms.reduce((acc, r) => acc + r.playerCount, 0) || mpPlayerCount;

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-y-auto pointer-events-none safe-hud-pad">
      {/* Subtle dark contrast gradient on left third over live 3D Hauz Khas flyover */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(10,12,16,0.9) 0%, rgba(10,12,16,0.62) 44%, rgba(10,12,16,0.08) 100%)',
        }}
      />

      <div className="relative z-10 flex-1 flex items-center px-3 py-3 sm:px-8 md:px-16">
        <div className="max-w-md sm:max-w-xl lg:max-w-md w-full pointer-events-auto">
          {/* Custom Inline SVG Emblem & Title Lockup */}
          <div className="mb-2.5 sm:mb-4">
            <svg
              viewBox="0 0 320 48"
              className="hidden sm:block w-48 h-7 mb-1.5 text-amber-400"
              aria-hidden="true"
            >
              <path
                d="M12 40 L20 12 L28 40 M15 30 L25 30 M44 40 L44 16 L54 16 L54 40 M40 40 L58 40 M70 40 L74 8 L78 40 M67 28 L81 28 M94 40 L94 22 Q104 10 114 22 L114 40"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <line x1="8" y1="44" x2="210" y2="44" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" />
            </svg>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-6xl font-extrabold tracking-tight text-white leading-none">
              {t.titleMain}
            </h1>
            <p className="font-hud text-xs sm:text-sm lg:text-xl tracking-[0.2em] text-amber-400 mt-1 font-semibold">
              {t.titleSub}
            </p>
          </div>

          {subPanel === 'none' && (
            <div className="space-y-2.5 sm:space-y-3 max-w-sm">
              {/* Language Switcher: Haryanvi / Hindi / English */}
              <div
                className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-stone-900/90 border border-white/12"
                role="group"
                aria-label={t.languageLabel}
              >
                {LANGUAGE_OPTIONS.map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    data-lang={lang.id}
                    onClick={() => onUpdateSettings({ language: lang.id })}
                    className={`py-1.5 px-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      settings.language === lang.id
                        ? 'bg-amber-500 text-stone-950'
                        : 'text-stone-300 hover:bg-stone-800'
                    }`}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>

              {/* Live Multiplayer Identity & Room Lobby */}
              <div className="p-2.5 sm:p-3.5 rounded-xl bg-stone-950/90 border border-white/12 space-y-2">
                <div className="flex items-center justify-between text-[10px] sm:text-[11px] font-hud tracking-wider">
                  <span className="flex items-center gap-1.5 text-emerald-400 font-bold">
                    <Wifi className="w-3 h-3" />
                    {mpConnected ? `${t.onlineLabel} · ${settings.roomCode}` : 'SOLO / OFFLINE READY'}
                  </span>
                  <span className="flex items-center gap-1 text-stone-300">
                    <Users className="w-3 h-3 text-amber-400" />
                    {totalOnline}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="mp-callsign" className="block text-[9px] uppercase text-stone-400 mb-0.5">
                      {t.playerTagLabel}
                    </label>
                    <input
                      id="mp-callsign"
                      type="text"
                      maxLength={18}
                      value={settings.playerName}
                      onChange={(e) => onUpdateSettings({ playerName: e.target.value })}
                      className="w-full px-2 py-1 rounded-lg bg-stone-900 border border-white/12 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label htmlFor="mp-room" className="block text-[9px] uppercase text-stone-400 mb-0.5">
                      {t.roomCodeLabel}
                    </label>
                    <input
                      id="mp-room"
                      type="text"
                      maxLength={20}
                      value={settings.roomCode}
                      onChange={(e) =>
                        onUpdateSettings({ roomCode: e.target.value.toUpperCase() })
                      }
                      className="w-full px-2 py-1 rounded-lg bg-stone-900 border border-white/12 text-xs font-hud text-amber-300 focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              </div>

              <nav className="flex flex-col gap-2" aria-label="Main Menu">
                <button
                  type="button"
                  data-start="true"
                  onClick={onNewGame}
                  className="w-full py-2.5 sm:py-3 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-display font-bold text-sm sm:text-base tracking-wide text-left transition-colors shadow-lg cursor-pointer"
                >
                  {t.playOnline}
                </button>

                <button
                  type="button"
                  disabled={!hasSaveGame}
                  onClick={onContinue}
                  className={`w-full py-3 px-6 rounded-xl font-display font-bold text-sm tracking-wide text-left border transition-colors ${
                    hasSaveGame
                      ? 'bg-stone-900/90 hover:bg-stone-800 text-white border-white/15 cursor-pointer'
                      : 'bg-stone-900/50 text-stone-500 border-white/5 cursor-not-allowed'
                  }`}
                >
                  {t.continueGame}
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSubPanel('settings')}
                    className="py-2.5 px-4 rounded-xl bg-stone-900/85 hover:bg-stone-800 text-stone-100 font-display font-semibold text-sm text-left border border-white/10 transition-colors cursor-pointer"
                  >
                    {t.settings}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSubPanel('credits')}
                    className="py-2.5 px-4 rounded-xl bg-stone-900/85 hover:bg-stone-800 text-stone-100 font-display font-semibold text-sm text-left border border-white/10 transition-colors cursor-pointer"
                  >
                    {t.credits}
                  </button>
                </div>
              </nav>
            </div>
          )}

          {subPanel === 'settings' && (
            <div className="rounded-2xl bg-stone-950/95 border border-white/15 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-white">{t.settings}</h2>
                <button
                  type="button"
                  onClick={() => setSubPanel('none')}
                  className="text-xs font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
                >
                  {t.back}
                </button>
              </div>

              <div>
                <label className="block text-xs text-stone-400 mb-1.5">{t.languageLabel}</label>
                <div className="grid grid-cols-3 gap-2">
                  {LANGUAGE_OPTIONS.map((lang) => (
                    <button
                      key={lang.id}
                      type="button"
                      onClick={() => onUpdateSettings({ language: lang.id })}
                      className={`py-2 rounded-lg text-xs font-bold whitespace-nowrap border cursor-pointer ${
                        settings.language === lang.id
                          ? 'bg-amber-500 text-stone-950 border-amber-400'
                          : 'bg-stone-900 text-stone-300 border-white/10 hover:bg-stone-800'
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs text-stone-400 mb-1.5">{t.graphicsPreset}</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['low', 'medium', 'high'] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => onUpdateSettings({ graphics: preset })}
                      className={`py-2 rounded-lg text-xs font-bold uppercase border cursor-pointer ${
                        settings.graphics === preset
                          ? 'bg-amber-500 text-stone-950 border-amber-400'
                          : 'bg-stone-900 text-stone-300 border-white/10 hover:bg-stone-800'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="menu-master-vol" className="flex justify-between text-xs text-stone-300 mb-1">
                  <span>{t.masterVolume}</span>
                  <span className="font-hud">{Math.round(settings.masterVolume * 100)}%</span>
                </label>
                <input
                  id="menu-master-vol"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.masterVolume}
                  onChange={(e) => onUpdateSettings({ masterVolume: parseFloat(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>

              <div>
                <label htmlFor="menu-sfx-vol" className="flex justify-between text-xs text-stone-300 mb-1">
                  <span>{t.sfxVolume}</span>
                  <span className="font-hud">{Math.round(settings.sfxVolume * 100)}%</span>
                </label>
                <input
                  id="menu-sfx-vol"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.sfxVolume}
                  onChange={(e) => onUpdateSettings({ sfxVolume: parseFloat(e.target.value) })}
                  className="w-full accent-amber-500"
                />
              </div>

              <label className="flex items-center justify-between text-xs text-stone-200 pt-1">
                <span>{t.autoDayNight}</span>
                <input
                  type="checkbox"
                  checked={settings.autoDayNight}
                  onChange={(e) => onUpdateSettings({ autoDayNight: e.target.checked })}
                  className="accent-amber-500 w-4 h-4"
                />
              </label>
            </div>
          )}

          {subPanel === 'credits' && (
            <div className="rounded-2xl bg-stone-950/95 border border-white/15 p-6 space-y-3 text-sm text-stone-300">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-white">{t.credits}</h2>
                <button
                  type="button"
                  onClick={() => setSubPanel('none')}
                  className="text-xs font-semibold text-amber-400 hover:text-amber-300 cursor-pointer"
                >
                  {t.back}
                </button>
              </div>
              <p className="text-xs leading-relaxed text-stone-300">
                <strong className="text-white">South Delhi: The Capital</strong> — Hauz Khas Village,
                Greater Kailash, Saket, Mehrauli, &amp; Vasant Kunj.
              </p>
              <p className="text-xs leading-relaxed text-stone-400">
                District layout &amp; arterial road network inspired by OpenStreetMap geographic data
                (© OpenStreetMap contributors, ODbL). Procedural 3D architecture, PBR textures, and
                Web Audio synthesis run natively in WebGL.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Flat borderless control hint in bottom safe margin */}
      <div className="relative z-10 px-8 md:px-16 pb-6 text-xs text-stone-400 tracking-wide">
        {t.controlsHint}
      </div>
    </div>
  );
}
