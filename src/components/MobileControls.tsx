import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Car,
  Crosshair,
  Flame,
  Footprints,
  Hand,
  RefreshCw,
  ArrowUp,
  Volume2,
  Zap,
} from 'lucide-react';

interface MobileControlsProps {
  inVehicle: boolean;
  nearbyVehicleName: string | null;
  interactPrompt: string | null;
  ammoMaxMag: number;
  ammoInMag: number;
  isReloading: boolean;
  isNitroActive: boolean;
  nitroPct: number;
  onMove: (x: number, y: number) => void;
  onSprint: (active: boolean) => void;
  onHandbrake: (active: boolean) => void;
  onJump: () => void;
  onAttack: () => void;
  onInteract: () => void;
  onToggleVehicle: () => void;
  onHorn: () => void;
  onReload: () => void;
  onCycleCamera: () => void;
}

const JOYSTICK_RADIUS = 50;
const DEADZONE = 0.09;

export function MobileControls({
  inVehicle,
  nearbyVehicleName,
  interactPrompt,
  ammoMaxMag,
  ammoInMag,
  isReloading,
  isNitroActive,
  nitroPct,
  onMove,
  onSprint,
  onHandbrake,
  onJump,
  onAttack,
  onInteract,
  onToggleVehicle,
  onHorn,
  onReload,
  onCycleCamera,
}: MobileControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const centerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const attackTimerRef = useRef<number | null>(null);

  const [knob, setKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [joystickActive, setJoystickActive] = useState(false);
  const [sprintHeld, setSprintHeld] = useState(false);
  const [brakeHeld, setBrakeHeld] = useState(false);
  const [fireHeld, setFireHeld] = useState(false);

  const resetJoystick = () => {
    pointerIdRef.current = null;
    setJoystickActive(false);
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };

  const stopAutoFire = () => {
    setFireHeld(false);
    if (attackTimerRef.current !== null) {
      window.clearInterval(attackTimerRef.current);
      attackTimerRef.current = null;
    }
  };

  useEffect(() => {
    const clearAll = () => {
      resetJoystick();
      stopAutoFire();
      setSprintHeld(false);
      setBrakeHeld(false);
      onSprint(false);
      onHandbrake(false);
    };
    window.addEventListener('blur', clearAll);
    document.addEventListener('visibilitychange', clearAll);
    return () => {
      window.removeEventListener('blur', clearAll);
      document.removeEventListener('visibilitychange', clearAll);
      stopAutoFire();
      onMove(0, 0);
      onSprint(false);
      onHandbrake(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateStickFromPoint = (clientX: number, clientY: number) => {
    const dx = clientX - centerRef.current.x;
    const dy = clientY - centerRef.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(JOYSTICK_RADIUS, dist);
    const angle = Math.atan2(dy, dx);
    const kx = clampedDist * Math.cos(angle);
    const ky = clampedDist * Math.sin(angle);
    setKnob({ x: kx, y: ky });

    const norm = clampedDist / JOYSTICK_RADIUS;
    if (norm < DEADZONE) {
      onMove(0, 0);
      return;
    }
    const scaled = (norm - DEADZONE) / (1 - DEADZONE);
    onMove(Math.cos(angle) * scaled, -Math.sin(angle) * scaled);
  };

  const handleStickDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.preventDefault();
    if (pointerIdRef.current !== null) return;
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    centerRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    pointerIdRef.current = e.pointerId;
    setJoystickActive(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer capture limitations
    }
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleStickMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    e.preventDefault();
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleStickUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    e.preventDefault();
    resetJoystick();
  };

  const startFire = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture limitations
    }
    setFireHeld(true);
    onAttack();
    if (attackTimerRef.current !== null) window.clearInterval(attackTimerRef.current);
    attackTimerRef.current = window.setInterval(() => {
      onAttack();
    }, 170);
  };

  const stopFire = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    e.preventDefault();
    stopAutoFire();
  };

  const canReload = !inVehicle && ammoMaxMag > 0 && ammoInMag < ammoMaxMag && !isReloading;
  const showCarHighlight = inVehicle || Boolean(nearbyVehicleName);

  return (
    <div
      data-testid="mobile-controls"
      className="fixed inset-0 z-25 pointer-events-none select-none"
      style={{
        paddingLeft: 'max(0.75rem, env(safe-area-inset-left))',
        paddingRight: 'max(0.75rem, env(safe-area-inset-right))',
        paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Left Thumb: Smooth Analog Virtual Joystick */}
      <div
        ref={padRef}
        data-testid="virtual-joystick"
        onPointerDown={handleStickDown}
        onPointerMove={handleStickMove}
        onPointerUp={handleStickUp}
        onPointerCancel={handleStickUp}
        className="touch-control pointer-events-auto fixed bottom-4 left-4 sm:bottom-6 sm:left-6 w-[124px] h-[124px] sm:w-[136px] sm:h-[136px] rounded-full flex items-center justify-center border transition-colors"
        style={{
          marginLeft: 'env(safe-area-inset-left)',
          marginBottom: 'env(safe-area-inset-bottom)',
          background: joystickActive ? 'rgba(12, 10, 9, 0.58)' : 'rgba(12, 10, 9, 0.36)',
          borderColor: joystickActive ? 'rgba(245, 158, 11, 0.7)' : 'rgba(255, 255, 255, 0.2)',
          backdropFilter: 'blur(6px)',
        }}
        aria-label={inVehicle ? 'Drive joystick' : 'Move joystick'}
      >
        {/* Subtle cardinal direction ticks */}
        <span className="absolute top-2.5 text-[9px] font-hud text-white/45 pointer-events-none">
          {inVehicle ? 'GAS' : '▲'}
        </span>
        <span className="absolute bottom-2.5 text-[9px] font-hud text-white/45 pointer-events-none">
          {inVehicle ? 'REV' : '▼'}
        </span>
        <span className="absolute left-2.5 text-[10px] font-hud text-white/45 pointer-events-none">
          ◀
        </span>
        <span className="absolute right-2.5 text-[10px] font-hud text-white/45 pointer-events-none">
          ▶
        </span>

        {/* Thumb Knob */}
        <div
          className="w-[52px] h-[52px] sm:w-[56px] sm:h-[56px] rounded-full border-2 shadow-xl pointer-events-none transition-transform duration-75 ease-out"
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
            transition: joystickActive ? 'none' : 'transform 120ms ease-out',
            background: joystickActive
              ? 'radial-gradient(circle at 35% 30%, #fbbf24, #b45309)'
              : 'radial-gradient(circle at 35% 30%, rgba(255,255,255,0.34), rgba(41,37,36,0.88))',
            borderColor: joystickActive ? '#fef3c7' : 'rgba(255,255,255,0.38)',
          }}
        />
      </div>

      {/* Right Thumb: Ergonomic GTA/Gangstar Action Arc */}
      <div
        className="pointer-events-none fixed bottom-4 right-4 sm:bottom-6 sm:right-6 w-[184px] h-[176px]"
        style={{
          marginRight: 'env(safe-area-inset-right)',
          marginBottom: 'env(safe-area-inset-bottom)',
        }}
      >
        {/* Contextual Interact / Enter Interior / Chai / Harvest */}
        {interactPrompt && (
          <button
            type="button"
            data-testid="touch-interact-btn"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onInteract();
            }}
            className="touch-control pointer-events-auto absolute top-0 left-0 px-3 py-2 rounded-full bg-amber-500/95 active:scale-95 text-stone-950 font-hud font-bold text-[11px] shadow-lg flex items-center gap-1 border border-amber-200 max-w-[140px]"
            aria-label="Interact"
          >
            <Hand className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">USE</span>
          </button>
        )}

        {/* Camera Zoom Toggle */}
        <button
          type="button"
          data-testid="touch-camera-btn"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onCycleCamera();
          }}
          className="touch-control pointer-events-auto absolute top-0 right-1 w-10 h-10 rounded-full bg-stone-950/70 active:bg-stone-700 border border-white/20 text-stone-200 flex items-center justify-center shadow-md backdrop-blur-sm"
          aria-label="Switch Camera Distance"
        >
          <Camera className="w-4 h-4" />
        </button>

        {/* Reload (only when gun has spent rounds) */}
        {canReload && (
          <button
            type="button"
            data-testid="touch-reload-btn"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onReload();
            }}
            className="touch-control pointer-events-auto absolute top-11 right-1 w-10 h-10 rounded-full bg-sky-950/85 active:bg-sky-700 border border-sky-400/50 text-sky-200 flex items-center justify-center shadow-md"
            aria-label="Reload Weapon"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        )}

        {/* Enter / Exit Vehicle */}
        <button
          type="button"
          data-testid="touch-vehicle-btn"
          onPointerDown={(e) => {
            e.stopPropagation();
            e.preventDefault();
            onToggleVehicle();
          }}
          className={`touch-control pointer-events-auto absolute top-12 left-3 w-12 h-12 rounded-full border flex flex-col items-center justify-center shadow-lg active:scale-95 transition-colors backdrop-blur-sm ${
            showCarHighlight
              ? 'bg-amber-500/90 border-amber-200 text-stone-950'
              : 'bg-stone-950/70 border-white/20 text-stone-200'
          }`}
          aria-label={inVehicle ? 'Exit Vehicle' : 'Enter Vehicle'}
        >
          <Car className="w-4 h-4" />
          <span className="text-[8px] font-hud font-bold leading-none mt-0.5">
            {inVehicle ? 'EXIT' : 'CAR'}
          </span>
        </button>

        {/* Secondary Left-Bottom: Sprint (on foot) / Horn (in vehicle) */}
        {inVehicle ? (
          <button
            type="button"
            data-testid="touch-horn-btn"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onHorn();
            }}
            className="touch-control pointer-events-auto absolute bottom-2 left-0 w-12 h-12 rounded-full bg-stone-950/75 active:bg-amber-500 active:text-stone-950 border border-white/25 text-amber-300 flex flex-col items-center justify-center shadow-lg backdrop-blur-sm"
            aria-label="Horn"
          >
            <Volume2 className="w-4 h-4" />
            <span className="text-[8px] font-hud font-bold leading-none mt-0.5">HORN</span>
          </button>
        ) : (
          <button
            type="button"
            data-testid="touch-sprint-btn"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setSprintHeld(true);
              onSprint(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setSprintHeld(false);
              onSprint(false);
            }}
            onPointerCancel={() => {
              setSprintHeld(false);
              onSprint(false);
            }}
            className={`touch-control pointer-events-auto absolute bottom-2 left-0 w-12 h-12 rounded-full border flex flex-col items-center justify-center shadow-lg backdrop-blur-sm transition-colors ${
              sprintHeld
                ? 'bg-emerald-500/90 border-emerald-200 text-stone-950'
                : 'bg-stone-950/70 border-white/22 text-stone-100'
            }`}
            aria-label="Sprint"
          >
            <Footprints className="w-4 h-4" />
            <span className="text-[8px] font-hud font-bold leading-none mt-0.5">RUN</span>
          </button>
        )}

        {/* Secondary Bottom-Center: Jump (on foot) / Handbrake Drift (in vehicle) */}
        {inVehicle ? (
          <button
            type="button"
            data-testid="touch-drift-btn"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setBrakeHeld(true);
              onHandbrake(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setBrakeHeld(false);
              onHandbrake(false);
            }}
            onPointerCancel={() => {
              setBrakeHeld(false);
              onHandbrake(false);
            }}
            className={`touch-control pointer-events-auto absolute bottom-14 right-14 w-13 h-13 rounded-full border flex flex-col items-center justify-center shadow-lg backdrop-blur-sm ${
              brakeHeld
                ? 'bg-rose-500/90 border-rose-200 text-white'
                : 'bg-stone-950/75 border-rose-400/40 text-rose-200'
            }`}
            aria-label="Handbrake Drift"
          >
            <Flame className="w-4 h-4" />
            <span className="text-[8px] font-hud font-bold leading-none mt-0.5">DRIFT</span>
          </button>
        ) : (
          <button
            type="button"
            data-testid="touch-jump-btn"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onJump();
            }}
            className="touch-control pointer-events-auto absolute bottom-14 right-14 w-13 h-13 rounded-full bg-stone-950/75 active:bg-amber-500 active:text-stone-950 border border-white/25 text-stone-100 flex flex-col items-center justify-center shadow-lg backdrop-blur-sm"
            aria-label="Jump"
          >
            <ArrowUp className="w-4 h-4" />
            <span className="text-[8px] font-hud font-bold leading-none mt-0.5">JUMP</span>
          </button>
        )}

        {/* Primary Right-Bottom: FIRE / HIT (on foot) or NITRO (in vehicle) */}
        {inVehicle ? (
          <button
            type="button"
            data-testid="touch-nitro-btn"
            onPointerDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setSprintHeld(true);
              onSprint(true);
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              e.preventDefault();
              setSprintHeld(false);
              onSprint(false);
            }}
            onPointerCancel={() => {
              setSprintHeld(false);
              onSprint(false);
            }}
            className={`touch-control pointer-events-auto absolute bottom-0 right-0 w-[68px] h-[68px] rounded-full border-2 flex flex-col items-center justify-center shadow-xl active:scale-95 transition-colors ${
              isNitroActive || sprintHeld
                ? 'bg-orange-500 border-amber-200 text-stone-950'
                : 'bg-sky-600/85 border-sky-300/80 text-white'
            }`}
            aria-label="Nitro Boost"
          >
            <Zap className="w-6 h-6" />
            <span className="text-[9px] font-hud font-bold leading-none mt-0.5">
              {nitroPct}%
            </span>
          </button>
        ) : (
          <button
            type="button"
            data-testid="touch-fire-btn"
            onPointerDown={startFire}
            onPointerUp={stopFire}
            onPointerCancel={stopFire}
            onPointerLeave={stopFire}
            className={`touch-control pointer-events-auto absolute bottom-0 right-0 w-[68px] h-[68px] rounded-full border-2 flex flex-col items-center justify-center shadow-xl active:scale-95 transition-colors ${
              fireHeld
                ? 'bg-rose-500 border-rose-100 text-white'
                : 'bg-rose-600/85 border-rose-300/75 text-white'
            }`}
            aria-label="Attack or Fire"
          >
            <Crosshair className="w-6 h-6" />
            <span className="text-[9px] font-hud font-bold leading-none mt-0.5">FIRE</span>
          </button>
        )}
      </div>
    </div>
  );
}
