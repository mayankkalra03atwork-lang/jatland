import { AABB, PlayerRuntime, VehicleRuntime, VehicleSpec } from './types';
import { WORLD_HALF_SIZE } from './worldLayout';

export const VEHICLE_CATALOG: Record<string, VehicleSpec> = {
  suv_thar: {
    kind: 'suv_thar',
    displayName: 'Kala Sher 4x4 (SUV)',
    maxSpeed: 31, // ~112 km/h
    accel: 17,
    reverseSpeed: 12,
    brakeDecel: 28,
    turnRate: 2.3,
    grip: 7.5,
    length: 4.1,
    width: 1.95,
    height: 1.85,
    wheelRadius: 0.44,
    mass: 1850,
    primaryColor: '#1c1917',
    secondaryColor: '#27272a',
  },
  suv_scorpio: {
    kind: 'suv_scorpio',
    displayName: 'Dabang N-Series SUV',
    maxSpeed: 33,
    accel: 16,
    reverseSpeed: 12,
    brakeDecel: 27,
    turnRate: 2.1,
    grip: 7.2,
    length: 4.5,
    width: 2.0,
    height: 1.9,
    wheelRadius: 0.44,
    mass: 2050,
    primaryColor: '#f8fafc',
    secondaryColor: '#334155',
  },
  sedan: {
    kind: 'sedan',
    displayName: 'Capital Dzire Sedan',
    maxSpeed: 34,
    accel: 16,
    reverseSpeed: 11,
    brakeDecel: 29,
    turnRate: 2.4,
    grip: 8.2,
    length: 4.3,
    width: 1.8,
    height: 1.48,
    wheelRadius: 0.36,
    mass: 1350,
    primaryColor: '#cbd5e1',
    secondaryColor: '#1e293b',
  },
  hatchback: {
    kind: 'hatchback',
    displayName: 'Metro Swift Hatch',
    maxSpeed: 30,
    accel: 18,
    reverseSpeed: 11,
    brakeDecel: 30,
    turnRate: 2.7,
    grip: 8.8,
    length: 3.7,
    width: 1.75,
    height: 1.46,
    wheelRadius: 0.34,
    mass: 1050,
    primaryColor: '#2563eb',
    secondaryColor: '#0f172a',
  },
  sports: {
    kind: 'sports',
    displayName: 'Aurobindo GT-R',
    maxSpeed: 44, // ~158 km/h
    accel: 24,
    reverseSpeed: 14,
    brakeDecel: 36,
    turnRate: 2.6,
    grip: 9.2,
    length: 4.4,
    width: 1.92,
    height: 1.24,
    wheelRadius: 0.36,
    mass: 1420,
    primaryColor: '#f59e0b',
    secondaryColor: '#18181b',
  },
  motorcycle: {
    kind: 'motorcycle',
    displayName: 'Royal Bullet 350',
    maxSpeed: 35,
    accel: 21,
    reverseSpeed: 5,
    brakeDecel: 32,
    turnRate: 3.1,
    grip: 8.5,
    length: 2.1,
    width: 0.78,
    height: 1.15,
    wheelRadius: 0.33,
    mass: 210,
    primaryColor: '#1e293b',
    secondaryColor: '#b45309',
    isTwoWheeler: true,
  },
  scooter: {
    kind: 'scooter',
    displayName: 'Saket Activa 125',
    maxSpeed: 24,
    accel: 15,
    reverseSpeed: 4,
    brakeDecel: 26,
    turnRate: 3.4,
    grip: 9.0,
    length: 1.8,
    width: 0.72,
    height: 1.1,
    wheelRadius: 0.25,
    mass: 115,
    primaryColor: '#e2e8f0',
    secondaryColor: '#475569',
    isTwoWheeler: true,
  },
  auto_rickshaw: {
    kind: 'auto_rickshaw',
    displayName: 'Delhi CNG Auto',
    maxSpeed: 22,
    accel: 14,
    reverseSpeed: 7,
    brakeDecel: 24,
    turnRate: 3.2,
    grip: 7.4,
    length: 2.6,
    width: 1.35,
    height: 1.75,
    wheelRadius: 0.28,
    mass: 420,
    primaryColor: '#16a34a',
    secondaryColor: '#facc15',
  },
  city_bus: {
    kind: 'city_bus',
    displayName: 'DTC Capital Low-Floor',
    maxSpeed: 23,
    accel: 9,
    reverseSpeed: 7,
    brakeDecel: 20,
    turnRate: 1.4,
    grip: 6.5,
    length: 9.2,
    width: 2.45,
    height: 3.05,
    wheelRadius: 0.5,
    mass: 9500,
    primaryColor: '#15803d',
    secondaryColor: '#f8fafc',
  },
  police: {
    kind: 'police',
    displayName: 'Delhi Police PCR',
    maxSpeed: 38,
    accel: 21,
    reverseSpeed: 13,
    brakeDecel: 32,
    turnRate: 2.5,
    grip: 8.4,
    length: 4.4,
    width: 1.92,
    height: 1.72,
    wheelRadius: 0.4,
    mass: 1780,
    primaryColor: '#f8fafc',
    secondaryColor: '#1d4ed8',
  },
  tractor: {
    kind: 'tractor',
    displayName: 'Swaraj 855 Jat Tractor',
    maxSpeed: 19,
    accel: 13,
    reverseSpeed: 9,
    brakeDecel: 26,
    turnRate: 2.2,
    grip: 9.0,
    length: 3.6,
    width: 2.05,
    height: 2.2,
    wheelRadius: 0.56,
    mass: 2400,
    primaryColor: '#2563eb',
    secondaryColor: '#e2e8f0',
  },
  suv_fortuner: {
    kind: 'suv_fortuner',
    displayName: 'Systumm Fortuner 4x4 (HR-26)',
    maxSpeed: 36,
    accel: 19,
    reverseSpeed: 13,
    brakeDecel: 30,
    turnRate: 2.2,
    grip: 7.8,
    length: 4.75,
    width: 2.04,
    height: 1.92,
    wheelRadius: 0.46,
    mass: 2150,
    primaryColor: '#f1f5f9',
    secondaryColor: '#18181b',
  },
  suv_endeavour: {
    kind: 'suv_endeavour',
    displayName: 'Black Endeavour VIP (HR-26)',
    maxSpeed: 35,
    accel: 18,
    reverseSpeed: 12,
    brakeDecel: 29,
    turnRate: 2.1,
    grip: 7.7,
    length: 4.82,
    width: 2.06,
    height: 1.94,
    wheelRadius: 0.46,
    mass: 2280,
    primaryColor: '#121316',
    secondaryColor: '#475569',
  },
  suv_bolero: {
    kind: 'suv_bolero',
    displayName: 'Desi Bolero Beast (HR-12)',
    maxSpeed: 28,
    accel: 14,
    reverseSpeed: 10,
    brakeDecel: 25,
    turnRate: 2.25,
    grip: 7.6,
    length: 4.15,
    width: 1.88,
    height: 1.88,
    wheelRadius: 0.42,
    mass: 1820,
    primaryColor: '#e5e7eb',
    secondaryColor: '#374151',
  },
  suv_gwagon: {
    kind: 'suv_gwagon',
    displayName: 'CyberHub G-Wagon 63 (DL-01)',
    maxSpeed: 40,
    accel: 23,
    reverseSpeed: 14,
    brakeDecel: 34,
    turnRate: 2.25,
    grip: 8.5,
    length: 4.65,
    width: 2.06,
    height: 1.96,
    wheelRadius: 0.46,
    mass: 2450,
    primaryColor: '#1a1b1f',
    secondaryColor: '#b45309',
  },
  vip_gypsy: {
    kind: 'vip_gypsy',
    displayName: 'Olive Desi Gypsy 4x4 (DL-3C)',
    maxSpeed: 30,
    accel: 17,
    reverseSpeed: 11,
    brakeDecel: 28,
    turnRate: 2.55,
    grip: 8.1,
    length: 3.95,
    width: 1.78,
    height: 1.82,
    wheelRadius: 0.41,
    mass: 1220,
    primaryColor: '#6f7354',
    secondaryColor: '#bfb594',
  },
  omni_van: {
    kind: 'omni_van',
    displayName: 'Delhi Omni Van (DL-4C)',
    maxSpeed: 25,
    accel: 13,
    reverseSpeed: 9,
    brakeDecel: 24,
    turnRate: 2.5,
    grip: 7.3,
    length: 3.5,
    width: 1.62,
    height: 1.82,
    wheelRadius: 0.31,
    mass: 920,
    primaryColor: '#e7e5e4',
    secondaryColor: '#292524',
  },
  delivery_truck: {
    kind: 'delivery_truck',
    displayName: 'UP-16 Tata Canter Truck',
    maxSpeed: 22,
    accel: 9.5,
    reverseSpeed: 7,
    brakeDecel: 20,
    turnRate: 1.5,
    grip: 6.8,
    length: 6.4,
    width: 2.28,
    height: 2.85,
    wheelRadius: 0.48,
    mass: 5800,
    primaryColor: '#d97706',
    secondaryColor: '#1e3a5f',
  },
  splendor: {
    kind: 'splendor',
    displayName: 'Desi Splendor+ (HR-13)',
    maxSpeed: 29,
    accel: 17,
    reverseSpeed: 4,
    brakeDecel: 28,
    turnRate: 3.3,
    grip: 8.8,
    length: 1.98,
    width: 0.72,
    height: 1.08,
    wheelRadius: 0.3,
    mass: 112,
    primaryColor: '#18181b',
    secondaryColor: '#dc2626',
    isTwoWheeler: true,
  },
  ktm_duke: {
    kind: 'ktm_duke',
    displayName: 'NCR Duke 390 Street',
    maxSpeed: 41,
    accel: 26,
    reverseSpeed: 5,
    brakeDecel: 34,
    turnRate: 3.4,
    grip: 9.1,
    length: 2.08,
    width: 0.78,
    height: 1.12,
    wheelRadius: 0.32,
    mass: 168,
    primaryColor: '#ea580c',
    secondaryColor: '#18181b',
    isTwoWheeler: true,
  },
  e_rickshaw: {
    kind: 'e_rickshaw',
    displayName: 'Delhi E-Rickshaw (Tuktuk)',
    maxSpeed: 16,
    accel: 11,
    reverseSpeed: 6,
    brakeDecel: 22,
    turnRate: 3.5,
    grip: 7.5,
    length: 2.55,
    width: 1.25,
    height: 1.78,
    wheelRadius: 0.27,
    mass: 360,
    primaryColor: '#0284c7',
    secondaryColor: '#f8fafc',
  },
};

export interface InputControls {
  forward: number; // -1..1
  right: number; // -1..1
  sprint: boolean;
  jumpOrHandbrake: boolean;
  jumpJustPressed: boolean;
}

export function resolveCircleAABB(
  x: number,
  z: number,
  radius: number,
  colliders: AABB[],
): { x: number; z: number; hit: boolean } {
  let outX = x;
  let outZ = z;
  let hit = false;

  for (let i = 0; i < colliders.length; i++) {
    const box = colliders[i];
    const closestX = Math.max(box.minX, Math.min(outX, box.maxX));
    const closestZ = Math.max(box.minZ, Math.min(outZ, box.maxZ));
    const dx = outX - closestX;
    const dz = outZ - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      hit = true;
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = radius - dist;
        outX += (dx / dist) * push;
        outZ += (dz / dist) * push;
      } else {
        // Inside AABB: push out along nearest edge
        const dLeft = Math.abs(outX - box.minX);
        const dRight = Math.abs(box.maxX - outX);
        const dTop = Math.abs(outZ - box.minZ);
        const dBottom = Math.abs(box.maxZ - outZ);
        const minEdge = Math.min(dLeft, dRight, dTop, dBottom);
        if (minEdge === dLeft) outX = box.minX - radius;
        else if (minEdge === dRight) outX = box.maxX + radius;
        else if (minEdge === dTop) outZ = box.minZ - radius;
        else outZ = box.maxZ + radius;
      }
    }
  }

  const limit = WORLD_HALF_SIZE - 10;
  if (outX < -limit) {
    outX = -limit;
    hit = true;
  } else if (outX > limit) {
    outX = limit;
    hit = true;
  }
  if (outZ < -limit) {
    outZ = -limit;
    hit = true;
  } else if (outZ > limit) {
    outZ = limit;
    hit = true;
  }

  return { x: outX, z: outZ, hit };
}

export function stepPlayerPhysics(
  player: PlayerRuntime,
  input: InputControls,
  cameraYaw: number,
  dt: number,
  colliders: AABB[],
): void {
  const clampedDt = Math.min(dt, 0.05);

  if (player.grounded) {
    player.coyoteTimer = 0.11;
  } else {
    player.coyoteTimer = Math.max(0, player.coyoteTimer - clampedDt);
  }

  if (input.jumpJustPressed) {
    player.jumpBufferTimer = 0.12;
  } else {
    player.jumpBufferTimer = Math.max(0, player.jumpBufferTimer - clampedDt);
  }

  // Movement vector relative to camera yaw (heading 0 looks toward -Z)
  const moveMag = Math.hypot(input.forward, input.right);
  const canSprint = input.sprint && player.stamina > 5 && moveMag > 0.1;
  if (canSprint) {
    player.stamina = Math.max(0, player.stamina - 22 * clampedDt);
  } else {
    player.stamina = Math.min(100, player.stamina + 16 * clampedDt);
  }

  const targetMaxSpeed = canSprint ? 10.5 : 5.8;
  let wishX = 0;
  let wishZ = 0;
  if (moveMag > 0.05) {
    const fwdX = -Math.sin(cameraYaw);
    const fwdZ = -Math.cos(cameraYaw);
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);
    wishX = fwdX * input.forward + rightX * input.right;
    wishZ = fwdZ * input.forward + rightZ * input.right;
    const len = Math.hypot(wishX, wishZ) || 1;
    wishX /= len;
    wishZ /= len;

    const targetHeading = Math.atan2(-wishX, -wishZ);
    let diff = targetHeading - player.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    player.heading += diff * Math.min(1, 14 * clampedDt);
    player.speed += (targetMaxSpeed - player.speed) * Math.min(1, 10 * clampedDt);
  } else {
    player.speed *= Math.exp(-14 * clampedDt);
    if (player.speed < 0.05) player.speed = 0;
  }

  const nextX = player.x + wishX * player.speed * clampedDt;
  const nextZ = player.z + wishZ * player.speed * clampedDt;

  const resolved = resolveCircleAABB(nextX, nextZ, 0.45, colliders);
  player.x = resolved.x;
  player.z = resolved.z;

  // Jump with coyote time & buffering
  if (player.jumpBufferTimer > 0 && player.coyoteTimer > 0) {
    player.vy = 7.4;
    player.grounded = false;
    player.coyoteTimer = 0;
    player.jumpBufferTimer = 0;
  }

  // Gravity & ground clamping
  player.vy -= 20 * clampedDt;
  player.y += player.vy * clampedDt;
  if (player.y <= 0) {
    player.y = 0;
    player.vy = 0;
    player.grounded = true;
  }

  // Distance-synced walk phase
  player.walkPhase += player.speed * clampedDt * 1.45;
}

export function stepVehiclePhysics(
  v: VehicleRuntime,
  input: InputControls,
  dt: number,
  colliders: AABB[],
  isRain: boolean,
): { collided: boolean; impactSpeed: number } {
  const clampedDt = Math.min(dt, 0.05);
  const spec = v.spec;
  const rainGripFactor = isRain ? 0.72 : 1.0;

  // Steering
  const targetSteer = -input.right * 0.58;
  v.steerAngle += (targetSteer - v.steerAngle) * Math.min(1, 11 * clampedDt);

  // Throttle / Braking / Reverse
  const throttle = input.forward;
  if (throttle > 0.05) {
    if (v.speed < -1) {
      v.speed += spec.brakeDecel * clampedDt;
    } else {
      v.speed += spec.accel * throttle * clampedDt;
    }
  } else if (throttle < -0.05) {
    if (v.speed > 1) {
      v.speed -= spec.brakeDecel * clampedDt;
    } else {
      v.speed += spec.accel * 0.65 * throttle * clampedDt;
    }
  } else {
    // Natural engine drag
    v.speed *= Math.exp(-1.5 * clampedDt);
    if (Math.abs(v.speed) < 0.08) v.speed = 0;
  }

  // Handbrake & Braking state
  v.isBraking = (throttle < -0.05 && v.speed > 0.5) || input.jumpOrHandbrake;
  if (input.jumpOrHandbrake) {
    v.speed *= Math.exp(-5.5 * clampedDt);
  }

  v.speed = Math.max(-spec.reverseSpeed, Math.min(spec.maxSpeed, v.speed));

  // Turn rate scales with speed (so stationary vehicles don't spin in place)
  const speedRatio = Math.min(1, Math.abs(v.speed) / 7);
  const dirSign = v.speed >= -0.1 ? 1 : -1;
  const handbrakeTurnBoost = input.jumpOrHandbrake ? 1.35 : 1.0;
  const yawDelta =
    v.steerAngle * spec.turnRate * speedRatio * dirSign * handbrakeTurnBoost * clampedDt;
  v.heading += yawDelta;

  // Lateral slip / drift
  const grip = spec.grip * rainGripFactor * (input.jumpOrHandbrake ? 0.35 : 1.0);
  v.lateralVel += -yawDelta * v.speed * 0.45;
  v.lateralVel *= Math.exp(-grip * clampedDt);

  // Integrate world position (heading 0 = -Z)
  const fwdX = -Math.sin(v.heading);
  const fwdZ = -Math.cos(v.heading);
  const rightX = Math.cos(v.heading);
  const rightZ = -Math.sin(v.heading);

  const nextX = v.x + (fwdX * v.speed + rightX * v.lateralVel) * clampedDt;
  const nextZ = v.z + (fwdZ * v.speed + rightZ * v.lateralVel) * clampedDt;

  const radius = Math.max(spec.width, spec.length * 0.65) * 0.52;
  const resolved = resolveCircleAABB(nextX, nextZ, radius, colliders);

  let impactSpeed = 0;
  if (resolved.hit) {
    impactSpeed = Math.abs(v.speed);
    if (impactSpeed > 6) {
      v.health = Math.max(10, v.health - impactSpeed * 0.9);
    }
    v.speed *= -0.28;
    v.lateralVel *= 0.2;
  }

  v.x = resolved.x;
  v.z = resolved.z;

  // Wheel rotation & suspension tilt
  v.wheelSpin += (v.speed / spec.wheelRadius) * clampedDt;
  const targetPitch = (throttle > 0.1 ? -0.025 : throttle < -0.1 ? 0.03 : 0) * Math.min(1, Math.abs(v.speed) / 15 + 0.3);
  const targetRoll =
    (spec.isTwoWheeler ? -v.steerAngle * 0.55 : v.steerAngle * 0.12) *
    Math.min(1, Math.abs(v.speed) / 14);
  v.pitch += (targetPitch - v.pitch) * Math.min(1, 10 * clampedDt);
  v.roll += (targetRoll - v.roll) * Math.min(1, 10 * clampedDt);

  return { collided: resolved.hit, impactSpeed };
}
