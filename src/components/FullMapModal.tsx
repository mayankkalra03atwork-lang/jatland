import { useEffect, useRef } from 'react';
import { Compass, Home, MapPin, Navigation, X } from 'lucide-react';
import { HAWELI_SAFEHOUSE, KHET_BOUNDS } from '../game/farming';
import { UI_STRINGS } from '../game/i18n';
import { DistrictId, GameLanguage, RemotePeerHudInfo, Vec2 } from '../game/types';
import {
  FLYOVERS,
  INTERACTIVE_SPOTS,
  OUTER_KHETS,
  YAMUNA_RIVER,
} from '../game/worldFeatures';
import { CP_VAULT_HEIST, TERRITORIES } from '../game/actionSystems';
import { INTERIOR_DEFS, InteriorId } from '../game/interiors';
import { BUILDINGS, DISTRICTS, ROADS, WORLD_HALF_SIZE } from '../game/worldLayout';

interface FullMapModalProps {
  language: GameLanguage;
  playerPos: Vec2;
  gpsTarget: Vec2 | null;
  gpsPath: Vec2[];
  ownedTerritoryIds?: string[];
  remotePeers?: RemotePeerHudInfo[];
  onSetWaypoint: (pt: Vec2 | null) => void;
  onFastTravel: (districtId: DistrictId) => void;
  onFastTravelLandmark: (spotId: string) => void;
  onEnterInterior: (id: InteriorId) => void;
  onGoToHaweli: () => void;
  onTeleportToPeer?: (peerId: string) => void;
  onClose: () => void;
}

export function FullMapModal({
  language,
  playerPos,
  gpsTarget,
  gpsPath,
  ownedTerritoryIds = [],
  remotePeers = [],
  onSetWaypoint,
  onFastTravel,
  onFastTravelLandmark,
  onEnterInterior,
  onGoToHaweli,
  onTeleportToPeer,
  onClose,
}: FullMapModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const t = UI_STRINGS[language];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    const span = WORLD_HALF_SIZE * 2;
    const toScreen = (wx: number, wz: number): [number, number] => [
      ((wx + WORLD_HALF_SIZE) / span) * w,
      ((wz + WORLD_HALF_SIZE) / span) * h,
    ];

    ctx.fillStyle = '#0e1318';
    ctx.fillRect(0, 0, w, h);

    // Subtle map grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let g = -700; g <= 700; g += 140) {
      const [gx] = toScreen(g, 0);
      const [, gy] = toScreen(0, g);
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    // District radius zones
    for (const d of DISTRICTS) {
      const [dx, dy] = toScreen(d.center.x, d.center.z);
      const rad = (d.radius / span) * w;
      ctx.fillStyle = `${d.accentColor}16`;
      ctx.beginPath();
      ctx.arc(dx, dy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `${d.accentColor}44`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Outer NCR Khets (Sarson Mustard, Wheat & Corn Belt)
    for (const k of OUTER_KHETS) {
      const [kx1, ky1] = toScreen(k.x - k.w * 0.5, k.z - k.d * 0.5);
      const [kx2, ky2] = toScreen(k.x + k.w * 0.5, k.z + k.d * 0.5);
      ctx.fillStyle =
        k.crop === 'sarson' ? 'rgba(202,138,4,0.34)' : k.crop === 'wheat' ? 'rgba(180,130,50,0.32)' : 'rgba(21,128,61,0.36)';
      ctx.fillRect(kx1, ky1, kx2 - kx1, ky2 - ky1);
    }

    // Yamuna River (North-South corridor)
    const [yrx1, yry1] = toScreen(YAMUNA_RIVER.centerX - YAMUNA_RIVER.width * 0.5, YAMUNA_RIVER.minZ);
    const [yrx2, yry2] = toScreen(YAMUNA_RIVER.centerX + YAMUNA_RIVER.width * 0.5, YAMUNA_RIVER.maxZ);
    ctx.fillStyle = '#0e4a63';
    ctx.fillRect(yrx1, yry1, yrx2 - yrx1, yry2 - yry1);
    ctx.font = '700 8px "Outfit", sans-serif';
    ctx.fillStyle = '#7dd3fc';
    ctx.fillText('YAMUNA', (yrx1 + yrx2) * 0.5, h * 0.34);

    // Hauz Khas Lake
    const [lx, ly] = toScreen(-68, -108);
    ctx.fillStyle = '#165b6d';
    ctx.fillRect(lx - (38 / span) * w, ly - (24 / span) * h, (76 / span) * w, (48 / span) * h);

    // Jat Ki Haweli Khet Farm Area
    const [kx1, ky1] = toScreen(KHET_BOUNDS.minX, KHET_BOUNDS.minZ);
    const [kx2, ky2] = toScreen(KHET_BOUNDS.maxX, KHET_BOUNDS.maxZ);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(kx1, ky1, kx2 - kx1, ky2 - ky1);
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 1;
    ctx.strokeRect(kx1, ky1, kx2 - kx1, ky2 - ky1);

    // Roads
    ctx.lineCap = 'round';
    for (const r of ROADS) {
      const [x1, y1] = toScreen(r.x1, r.z1);
      const [x2, y2] = toScreen(r.x2, r.z2);
      ctx.strokeStyle = '#3b4754';
      ctx.lineWidth = Math.max(5, (r.width / span) * w);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      if (r.hasDivider) {
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
    }

    // Buildings
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    for (const b of BUILDINGS) {
      const [bx, by] = toScreen(b.x, b.z);
      const bw = Math.max(4, (b.w / span) * w);
      const bh = Math.max(4, (b.d / span) * h);
      ctx.fillRect(bx - bw / 2, by - bh / 2, bw, bh);
      ctx.strokeRect(bx - bw / 2, by - bh / 2, bw, bh);
    }

    // GPS Path
    if (gpsPath.length >= 2) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      gpsPath.forEach((p, idx) => {
        const [px, py] = toScreen(p.x, p.z);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }

    // District labels
    ctx.font = '700 12px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    for (const d of DISTRICTS) {
      const [dx, dy] = toScreen(d.center.x, d.center.z);
      ctx.fillStyle = '#f8fafc';
      const label = t.districtNames[d.id] ?? d.name;
      ctx.fillText(label.toUpperCase(), dx, dy - 8);
    }

    // Haweli Safehouse Marker
    const [hx, hy] = toScreen(HAWELI_SAFEHOUSE.x, HAWELI_SAFEHOUSE.z);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '700 10px "Outfit", sans-serif';
    ctx.fillStyle = '#fde68a';
    ctx.fillText('JAT HAWELI', hx, hy - 9);

    // Flyover Deck Highlights
    for (const f of FLYOVERS) {
      const [fx1, fy1] = toScreen(f.centerX - f.deckLength * 0.5, f.centerZ);
      const [fx2, fy2] = toScreen(f.centerX + f.deckLength * 0.5, f.centerZ);
      ctx.strokeStyle = '#eab308';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(fx1, fy1);
      ctx.lineTo(fx2, fy2);
      ctx.stroke();
    }

    // Hookah & Food Pins
    for (const sp of INTERACTIVE_SPOTS) {
      if (sp.kind !== 'hookah' && sp.kind !== 'food') continue;
      const [sx, sy] = toScreen(sp.x, sp.z);
      ctx.fillStyle = sp.kind === 'hookah' ? '#f97316' : '#facc15';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Iconic NCR Landmark Markers
    const landmarks = [
      { x: 315, z: -625, label: 'RED FORT', color: '#f87171' },
      { x: 158, z: -625, label: 'JAMA MASJID', color: '#34d399' },
      { x: 0, z: -395, label: 'INDIA GATE', color: '#fbbf24' },
      { x: -178, z: -245, label: 'RAIL MUSEUM', color: '#38bdf8' },
      { x: 318, z: 210, label: 'LOTUS TEMPLE', color: '#e2e8f0' },
      { x: 458, z: -255, label: 'AKSHARDHAM', color: '#fb923c' },
      { x: -555, z: -245, label: 'IGI T3', color: '#7dd3fc' },
    ];
    ctx.font = '700 8.5px "Outfit", sans-serif';
    for (const lm of landmarks) {
      const [lmx, lmy] = toScreen(lm.x, lm.z);
      ctx.fillStyle = lm.color;
      ctx.beginPath();
      ctx.arc(lmx, lmy, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText(lm.label, lmx, lmy - 6);
    }

    // Target beacon
    if (gpsTarget) {
      const [tx, ty] = toScreen(gpsTarget.x, gpsTarget.z);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(tx, ty, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Syndicate Territory Turfs & CP Central Bank Heist Vault
    const ownedSet = new Set(ownedTerritoryIds);
    for (const terr of TERRITORIES) {
      const [tx, ty] = toScreen(terr.x, terr.z);
      const isOwned = ownedSet.has(terr.id);
      ctx.strokeStyle = isOwned ? '#10b981' : '#f43f5e';
      ctx.fillStyle = isOwned ? 'rgba(16,185,129,0.28)' : 'rgba(244,63,94,0.26)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(tx, ty, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    const [vx, vy] = toScreen(CP_VAULT_HEIST.x, CP_VAULT_HEIST.z);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(vx, vy, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '700 8px "Outfit", sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('BANK HEIST', vx, vy - 9);

    // Online Multiplayer Friend Markers
    for (const peer of remotePeers) {
      const [fx, fy] = toScreen(peer.x, peer.z);
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(fx, fy, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = '700 9px "Outfit", sans-serif';
      ctx.fillStyle = '#a5f3fc';
      ctx.fillText(peer.name, fx, fy - 10);
    }

    // Player Marker
    const [px, py] = toScreen(playerPos.x, playerPos.z);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [playerPos, gpsTarget, gpsPath, ownedTerritoryIds, remotePeers, t]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    const wx = nx * WORLD_HALF_SIZE * 2 - WORLD_HALF_SIZE;
    const wz = ny * WORLD_HALF_SIZE * 2 - WORLD_HALF_SIZE;
    onSetWaypoint({ x: Math.round(wx), z: Math.round(wz) });
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-stone-950/90 p-2 sm:p-6 pointer-events-auto"
      role="dialog"
      aria-label={t.mapTitle}
    >
      <div className="w-full max-w-5xl max-h-[92dvh] overflow-y-auto rounded-2xl border border-white/15 bg-stone-900 text-stone-100 shadow-2xl flex flex-col lg:flex-row">
        {/* Left Interactive Map Canvas */}
        <div className="relative flex-1 p-3 sm:p-5 bg-stone-950 flex flex-col items-center justify-center">
          <div className="w-full flex items-center justify-between gap-2 mb-2 sm:mb-3">
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white truncate">
                {t.mapTitle}
              </h2>
              <p className="text-[11px] sm:text-xs text-stone-400 truncate">{t.mapSubtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onSetWaypoint(null)}
              className="px-2.5 sm:px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-medium text-stone-200 border border-white/10 cursor-pointer shrink-0"
            >
              {t.clearWaypoint}
            </button>
          </div>

          <canvas
            ref={canvasRef}
            width={560}
            height={560}
            onClick={handleCanvasClick}
            className="w-full max-w-[min(540px,55dvh)] aspect-square rounded-xl border border-white/10 cursor-crosshair"
          />

          <div className="w-full mt-2 flex flex-wrap items-center justify-between gap-1 text-[10px] sm:text-[11px] text-stone-400">
            <span>Geographic reference inspired by OpenStreetMap Delhi NCR layout</span>
            <span>© OpenStreetMap contributors (ODbL)</span>
          </div>
        </div>

        {/* Right District Directory & Fast Travel */}
        <div className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-white/10 p-5 flex flex-col justify-between bg-stone-900">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
                <Compass className="w-4 h-4" />
                <span>{t.districtsHeading}</span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.close}
                className="p-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 max-h-[470px] overflow-y-auto pr-1">
              {/* Online Friends Section */}
              {remotePeers.length > 0 && (
                <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-400/40 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                    Online Friends ({remotePeers.length})
                  </div>
                  <div className="space-y-1.5">
                    {remotePeers.map((peer) => {
                      const distM = Math.round(Math.hypot(peer.x - playerPos.x, peer.z - playerPos.z));
                      return (
                        <div
                          key={peer.id}
                          className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-stone-950/85 border border-white/10"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">{peer.name}</div>
                            <div className="text-[10px] text-cyan-300 font-hud">
                              {distM}m{peer.inVehicle ? ' · Driving' : ''}
                            </div>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onSetWaypoint({ x: Math.round(peer.x), z: Math.round(peer.z) })}
                              className="px-2 py-1 rounded bg-stone-800 hover:bg-stone-700 text-[10px] font-semibold text-stone-200 cursor-pointer"
                            >
                              GPS
                            </button>
                            {onTeleportToPeer && (
                              <button
                                type="button"
                                onClick={() => onTeleportToPeer(peer.id)}
                                className="px-2 py-1 rounded bg-cyan-500 hover:bg-cyan-400 text-[10px] font-bold text-stone-950 cursor-pointer"
                              >
                                Go
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Jat Ki Haweli Safehouse & Khet Featured Card */}
              <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/40 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                  <Home className="w-4 h-4 shrink-0" />
                  <span>{t.haweliName}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onSetWaypoint({ x: HAWELI_SAFEHOUSE.x, z: HAWELI_SAFEHOUSE.z })}
                    className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-medium text-stone-200 cursor-pointer"
                  >
                    <Navigation className="w-3.5 h-3.5 text-sky-400" />
                    <span>{t.gpsRouteBtn}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="goto-haweli-btn"
                    onClick={onGoToHaweli}
                    className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-stone-950 cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{t.gpsHaweliBtn}</span>
                  </button>
                </div>
              </div>

              {/* Walk-In Building Interiors (Instant Explore) */}
              <div className="p-3 rounded-xl bg-sky-950/35 border border-sky-500/35 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
                  {language === 'en' ? 'Walk-In Interiors (Enter)' : 'बिल्डिंग के अंदर जाएँ'}
                </div>
                <div className="space-y-1.5">
                  {INTERIOR_DEFS.map((room) => (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => onEnterInterior(room.id)}
                      className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-stone-900/90 hover:bg-sky-500 hover:text-stone-950 text-left text-xs font-medium text-stone-100 border border-white/10 transition-colors cursor-pointer"
                    >
                      <span className="truncate">
                        {language === 'en' ? room.nameEn : language === 'hi' ? room.nameHi : room.nameHr}
                      </span>
                      <span className="shrink-0 text-[10px] font-bold opacity-80">
                        {language === 'en' ? 'ENTER' : 'अंदर'}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Iconic Delhi NCR Landmarks Quick Jump */}
              <div className="p-3 rounded-xl bg-stone-950/80 border border-white/10 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  {language === 'en' ? 'Iconic Landmarks' : 'प्रसिद्ध ठिकाने'}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {INTERACTIVE_SPOTS.filter((s) => s.id.startsWith('lm_')).map((lm) => (
                    <button
                      key={lm.id}
                      type="button"
                      onClick={() => onFastTravelLandmark(lm.id)}
                      className="px-2 py-1.5 rounded-lg bg-stone-900 hover:bg-amber-500 hover:text-stone-950 text-[11px] font-medium text-stone-200 border border-white/10 truncate cursor-pointer"
                    >
                      {language === 'en' ? lm.nameEn.split('·')[0].trim() : language === 'hi' ? lm.nameHi.split('·')[0].trim() : lm.nameHr}
                    </button>
                  ))}
                </div>
              </div>

              {DISTRICTS.map((d) => (
                <div
                  key={d.id}
                  className="p-3 rounded-xl bg-stone-950/80 border border-white/10 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {t.districtNames[d.id] ?? d.name}
                      </div>
                      <div className="text-xs text-stone-400">{d.subtitle}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onSetWaypoint(d.center)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-xs font-medium text-stone-200 cursor-pointer"
                    >
                      <Navigation className="w-3.5 h-3.5 text-sky-400" />
                      <span>{t.gpsRouteBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onFastTravel(d.id)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-stone-950 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{t.driveHereBtn}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-4 w-full py-2.5 rounded-xl bg-stone-100 hover:bg-white text-stone-950 font-semibold text-sm cursor-pointer"
          >
            {t.returnToGame}
          </button>
        </div>
      </div>
    </div>
  );
}
