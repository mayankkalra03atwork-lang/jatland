import { useEffect, useRef } from 'react';
import { HAWELI_SAFEHOUSE, KHET_BOUNDS } from '../game/farming';
import { RemotePeerHudInfo, Vec2 } from '../game/types';
import { INTERACTIVE_SPOTS, OUTER_KHETS, YAMUNA_RIVER } from '../game/worldFeatures';
import { BUILDINGS, ROADS } from '../game/worldLayout';

interface MinimapProps {
  playerPos: Vec2;
  playerHeading: number;
  gpsTarget: Vec2 | null;
  gpsPath: Vec2[];
  remotePeers?: RemotePeerHudInfo[];
  compact?: boolean;
}

export function Minimap({
  playerPos,
  playerHeading,
  gpsTarget,
  gpsPath,
  remotePeers = [],
  compact = false,
}: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 168;
    const half = size / 2;
    const scale = 0.56; // pixels per meter

    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#0d131a';
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(half, half);

    const toMini = (wx: number, wz: number): [number, number] => [
      (wx - playerPos.x) * scale,
      (wz - playerPos.z) * scale,
    ];

    // Draw Outer NCR Khets
    for (const k of OUTER_KHETS) {
      const [ox, oy] = toMini(k.x - k.w * 0.5, k.z - k.d * 0.5);
      ctx.fillStyle = k.crop === 'sarson' ? '#6b5c14' : '#1b4728';
      ctx.fillRect(ox, oy, k.w * scale, k.d * scale);
    }

    // Draw Yamuna River
    const [yrx, yry] = toMini(YAMUNA_RIVER.centerX - YAMUNA_RIVER.width * 0.5, YAMUNA_RIVER.minZ);
    ctx.fillStyle = '#0f475f';
    ctx.fillRect(yrx, yry, YAMUNA_RIVER.width * scale, (YAMUNA_RIVER.maxZ - YAMUNA_RIVER.minZ) * scale);

    // Draw Khet Farm green patch behind Jat Haweli
    const [kx, ky] = toMini(KHET_BOUNDS.minX, KHET_BOUNDS.minZ);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(
      kx,
      ky,
      (KHET_BOUNDS.maxX - KHET_BOUNDS.minX) * scale,
      (KHET_BOUNDS.maxZ - KHET_BOUNDS.minZ) * scale,
    );

    // Draw roads
    ctx.lineCap = 'round';
    for (const r of ROADS) {
      const [x1, y1] = toMini(r.x1, r.z1);
      const [x2, y2] = toMini(r.x2, r.z2);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = Math.max(4, r.width * scale);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Draw nearby buildings
    ctx.fillStyle = '#1e293b';
    for (const b of BUILDINGS) {
      const [bx, by] = toMini(b.x, b.z);
      if (Math.abs(bx) > half + 40 || Math.abs(by) > half + 40) continue;
      const w = b.w * scale;
      const h = b.d * scale;
      ctx.fillRect(bx - w / 2, by - h / 2, w, h);
    }

    // Haweli Home badge
    const [hx, hy] = toMini(HAWELI_SAFEHOUSE.x, HAWELI_SAFEHOUSE.z);
    if (Math.abs(hx) < half + 12 && Math.abs(hy) < half + 12) {
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(hx, hy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Interactive spots (Hookah orange, Food yellow, Landmarks cyan)
    for (const sp of INTERACTIVE_SPOTS) {
      const [sx, sy] = toMini(sp.x, sp.z);
      if (Math.abs(sx) > half + 8 || Math.abs(sy) > half + 8) continue;
      ctx.fillStyle = sp.kind === 'hookah' ? '#f97316' : sp.kind === 'food' ? '#facc15' : sp.kind === 'daangar' ? '#f8fafc' : '#38bdf8';
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw GPS path
    if (gpsPath.length >= 2) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      gpsPath.forEach((pt, idx) => {
        const [gx, gy] = toMini(pt.x, pt.z);
        if (idx === 0) ctx.moveTo(gx, gy);
        else ctx.lineTo(gx, gy);
      });
      ctx.stroke();
    }

    // Draw GPS target marker
    if (gpsTarget) {
      const [tx, ty] = toMini(gpsTarget.x, gpsTarget.z);
      const clampedDist = Math.hypot(tx, ty);
      let mx = tx;
      let my = ty;
      if (clampedDist > half - 10) {
        const ratio = (half - 10) / clampedDist;
        mx *= ratio;
        my *= ratio;
      }
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(mx, my, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Draw online multiplayer friends (cyan dots, clamped to radar edge when far)
    for (const peer of remotePeers) {
      const [fx, fy] = toMini(peer.x, peer.z);
      const distPx = Math.hypot(fx, fy);
      let mx = fx;
      let my = fy;
      const isEdge = distPx > half - 9;
      if (isEdge) {
        const ratio = (half - 9) / distPx;
        mx *= ratio;
        my *= ratio;
      }
      ctx.fillStyle = peer.inVehicle ? '#38bdf8' : '#22d3ee';
      ctx.beginPath();
      ctx.arc(mx, my, isEdge ? 4 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Draw Player arrow
    ctx.rotate(-playerHeading);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }, [playerPos, playerHeading, gpsTarget, gpsPath, remotePeers]);

  return (
    <div className="relative rounded-xl overflow-hidden border border-white/15 bg-stone-950/90 shadow-lg w-fit">
      <canvas
        ref={canvasRef}
        width={168}
        height={168}
        className={
          compact
            ? 'block w-[78px] h-[78px] sm:w-[92px] sm:h-[92px] lg:w-[120px] lg:h-[120px]'
            : 'block w-[88px] h-[88px] sm:w-[118px] sm:h-[118px] lg:w-[144px] lg:h-[144px]'
        }
      />
      <div className="absolute top-1 left-1.5 text-[9px] sm:text-[10px] font-hud tracking-wider text-stone-300 uppercase">
        N
      </div>
    </div>
  );
}
