import * as THREE from 'three';
import { createLicensePlateTexture, createNameplateTexture } from './textures';
import { VehicleKind, VehicleSpec } from './types';

export interface PlayerRig {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  proceduralGroup: THREE.Group;
  customSlot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  head: THREE.Group;
  hairGroup: THREE.Group;
  pagdiGroup: THREE.Group;
  kurtaMat: THREE.MeshStandardMaterial;
  nameSprite?: THREE.Sprite;
  updateRealPose?: (speed: number, walkPhase: number, timeSec: number) => void;
}

export interface VehicleRig {
  group: THREE.Group;
  chassisGroup: THREE.Group;
  proceduralChassis: THREE.Group;
  proceduralWheelGroup: THREE.Group;
  customSlot: THREE.Group;
  wheels: THREE.Object3D[];
  frontSteerPivots: THREE.Group[];
  bodyMat: THREE.MeshPhysicalMaterial;
  headlights: THREE.MeshStandardMaterial;
  taillights: THREE.MeshStandardMaterial;
  policeLightRed?: THREE.MeshStandardMaterial;
  policeLightBlue?: THREE.MeshStandardMaterial;
  nameSprite?: THREE.Sprite;
  wheelSpinSign?: number;
}

export interface NpcRig {
  group: THREE.Group;
  proceduralBody: THREE.Group;
  realNpcSlot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  updateRealPose?: (speed: number, walkPhase: number, timeSec: number) => void;
}

function makeContactShadow(shadowTex: THREE.Texture, w: number, l: number): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(w, l);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.88,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.026;
  mesh.renderOrder = 1;
  return mesh;
}

export function createPlayerNameSprite(name: string, sub = 'HR-26'): THREE.Sprite {
  const tex = createNameplateTexture(name, sub);
  const img = tex.image as HTMLCanvasElement | undefined;
  const aspect = img && img.height > 0 ? img.width / img.height : 4;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.28 * aspect, 0.28, 1);
  return sprite;
}

export interface PlayerRigOptions {
  kurtaColor?: string;
  hasPagdi?: boolean;
  nameLabel?: string;
}

export function buildPlayerRig(
  shadowTex: THREE.Texture,
  options: PlayerRigOptions = {},
): PlayerRig {
  const group = new THREE.Group();
  group.add(makeContactShadow(shadowTex, 1.45, 1.45));

  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const proceduralGroup = new THREE.Group();
  bodyPivot.add(proceduralGroup);

  const customSlot = new THREE.Group();
  bodyPivot.add(customSlot);

  // Haryana ka Jat: Sculpted muscular physique, Kurta + Sadri Nehru Vest, Silver Kada, Aviators, Curled Handlebar Moustache & Optional Pagdi
  const kurtaMat = new THREE.MeshStandardMaterial({
    color: options.kurtaColor ?? '#f8fafc',
    roughness: 0.78,
    metalness: 0.02,
  });
  const vestMat = new THREE.MeshStandardMaterial({
    color: 0x16161a,
    roughness: 0.6,
    metalness: 0.1,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.2,
    metalness: 0.92,
  });
  const kadaMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.14,
    metalness: 0.94,
  });
  const denimMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.82,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc48452,
    roughness: 0.58,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x121215,
    roughness: 0.86,
  });
  const pagdiMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.75,
  });
  const mojariMat = new THREE.MeshStandardMaterial({
    color: 0x3b2012,
    roughness: 0.38,
    metalness: 0.14,
  });
  const glassesMat = new THREE.MeshPhysicalMaterial({
    color: 0x050608,
    roughness: 0.05,
    metalness: 0.9,
    clearcoat: 1.0,
  });

  const makeLeg = (offsetX: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(offsetX, 0.88, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.28, 6, 12), denimMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.28, 6, 12), denimMat);
    shin.position.y = -0.58;
    shin.castShadow = true;
    legPivot.add(shin);

    const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.14, 5, 10), mojariMat);
    shoe.rotation.x = Math.PI / 2;
    shoe.position.set(0, -0.82, -0.05);
    shoe.castShadow = true;
    legPivot.add(shoe);

    const toeTip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.09, 8), mojariMat);
    toeTip.rotation.x = -0.4;
    toeTip.position.set(0, -0.78, -0.17);
    legPivot.add(toeTip);

    proceduralGroup.add(legPivot);
    return legPivot;
  };

  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.195, 0.54, 14), kurtaMat);
  chest.scale.set(1.16, 1, 0.72);
  chest.position.y = 1.24;
  chest.castShadow = true;
  proceduralGroup.add(chest);

  const kurtaSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.255, 0.34, 14), kurtaMat);
  kurtaSkirt.scale.set(1.12, 1, 0.76);
  kurtaSkirt.position.y = 0.88;
  kurtaSkirt.castShadow = true;
  proceduralGroup.add(kurtaSkirt);

  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.208, 0.5, 14), vestMat);
  vest.scale.set(1.18, 1, 0.75);
  vest.position.y = 1.25;
  vest.castShadow = true;
  proceduralGroup.add(vest);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.08, 12), kurtaMat);
  collar.position.set(0, 1.53, 0);
  proceduralGroup.add(collar);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.14, 10), skinMat);
  neck.position.set(0, 1.57, 0);
  proceduralGroup.add(neck);

  const goldChain = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.015, 8, 18), goldMat);
  goldChain.rotation.x = Math.PI / 2 - 0.38;
  goldChain.position.set(0, 1.48, -0.06);
  proceduralGroup.add(goldChain);

  for (let b = 0; b < 3; b++) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10), goldMat);
    btn.rotation.x = Math.PI / 2;
    btn.position.set(0, 1.38 - b * 0.11, -0.158);
    proceduralGroup.add(btn);
  }

  const makeArm = (offsetX: number, isRight: boolean) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(offsetX, 1.44, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), kurtaMat);
    armPivot.add(shoulder);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.19, 6, 10), kurtaMat);
    upperArm.position.y = -0.15;
    upperArm.castShadow = true;
    armPivot.add(upperArm);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.22, 6, 10), skinMat);
    forearm.position.y = -0.39;
    forearm.castShadow = true;
    armPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 10), skinMat);
    hand.position.y = -0.54;
    armPivot.add(hand);

    if (isRight) {
      const kada = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.015, 8, 16), kadaMat);
      kada.rotation.x = Math.PI / 2;
      kada.position.y = -0.47;
      armPivot.add(kada);
    } else {
      const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.032, 12), goldMat);
      watch.position.y = -0.46;
      armPivot.add(watch);
    }

    proceduralGroup.add(armPivot);
    return armPivot;
  };

  const leftArm = makeArm(-0.33, false);
  const rightArm = makeArm(0.33, true);

  const head = new THREE.Group();
  head.position.set(0, 1.72, 0);
  proceduralGroup.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.142, 16, 14), skinMat);
  cranium.scale.set(0.95, 1.12, 1.02);
  cranium.castShadow = true;
  head.add(cranium);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.065, 8), skinMat);
  nose.rotation.x = -Math.PI / 2 + 0.35;
  nose.position.set(0, -0.01, -0.145);
  head.add(nose);

  for (const ex of [-0.135, 0.135]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), skinMat);
    ear.scale.set(0.55, 1.1, 0.8);
    ear.position.set(ex, -0.01, 0);
    head.add(ear);
  }

  for (const lx of [-0.056, 0.056]) {
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.04, 0.02, 12), glassesMat);
    lens.rotation.x = Math.PI / 2;
    lens.scale.set(1.15, 1, 0.85);
    lens.position.set(lx, 0.025, -0.138);
    head.add(lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.012, 0.02), goldMat);
  bridge.position.set(0, 0.04, -0.142);
  head.add(bridge);

  const stacheCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.105, -0.028, -0.118),
    new THREE.Vector3(-0.075, -0.062, -0.14),
    new THREE.Vector3(0, -0.048, -0.148),
    new THREE.Vector3(0.075, -0.062, -0.14),
    new THREE.Vector3(0.105, -0.028, -0.118),
  ]);
  head.add(new THREE.Mesh(new THREE.TubeGeometry(stacheCurve, 16, 0.014, 7, false), hairMat));

  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), hairMat);
  beard.scale.set(0.95, 0.72, 0.94);
  beard.position.set(0, -0.065, -0.012);
  head.add(beard);

  const hairGroup = new THREE.Group();
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 10), hairMat);
  hairTop.scale.set(0.98, 0.72, 1.05);
  hairTop.position.set(0, 0.072, 0.008);
  hairGroup.add(hairTop);
  head.add(hairGroup);

  const pagdiGroup = new THREE.Group();
  const pagdiBase = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.055, 10, 20), pagdiMat);
  pagdiBase.rotation.x = Math.PI / 2 - 0.14;
  pagdiBase.position.set(0, 0.095, 0.01);
  pagdiGroup.add(pagdiBase);

  const pagdiCrown = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 10), pagdiMat);
  pagdiCrown.scale.set(1.06, 0.65, 1.08);
  pagdiCrown.position.set(0, 0.115, 0.01);
  pagdiGroup.add(pagdiCrown);

  const kalgi = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.15, 8), pagdiMat);
  kalgi.position.set(0.11, 0.18, 0.0);
  kalgi.rotation.z = -0.35;
  pagdiGroup.add(kalgi);

  pagdiGroup.visible = Boolean(options.hasPagdi);
  hairGroup.visible = !options.hasPagdi;
  head.add(pagdiGroup);

  let nameSprite: THREE.Sprite | undefined;
  if (options.nameLabel) {
    nameSprite = createPlayerNameSprite(options.nameLabel, 'ONLINE');
    nameSprite.position.set(0, 2.42, 0);
    group.add(nameSprite);
  }

  return {
    group,
    bodyPivot,
    proceduralGroup,
    customSlot,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    head,
    hairGroup,
    pagdiGroup,
    kurtaMat,
    nameSprite,
  };
}

// =============================================================================
// SHOWROOM AUTOMOTIVE HELPERS & SHARED MATERIALS
// =============================================================================

type WheelStyle = 'alloy' | 'offroad' | 'chrome_multi' | 'wire_spoke' | 'tractor';

interface SharedWheelAssets {
  tireGeo: THREE.LatheGeometry;
  barrelGeo: THREE.CylinderGeometry;
  faceGeo: THREE.CircleGeometry;
  lipGeo: THREE.TorusGeometry;
  tireMat: THREE.MeshStandardMaterial;
  barrelMat: THREE.MeshStandardMaterial;
  faceMats: Map<string, THREE.MeshStandardMaterial>;
  lipMats: Map<string, THREE.MeshStandardMaterial>;
}

let cachedWheelAssets: SharedWheelAssets | null = null;
const plateTexCache = new Map<string, THREE.CanvasTexture>();

function buildWheelFaceTexture(
  style: WheelStyle,
  rimHex: number,
  caliperHex: number,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size * 0.5;
  const r = size * 0.49;
  const rimCol = '#' + rimHex.toString(16).padStart(6, '0');
  const calCol = '#' + caliperHex.toString(16).padStart(6, '0');

  ctx.clearRect(0, 0, size, size);

  // Dark inner wheel well barrel shadow
  const bg = ctx.createRadialGradient(c, c, r * 0.1, c, c, r);
  bg.addColorStop(0, '#0a0b0e');
  bg.addColorStop(0.84, '#12141a');
  bg.addColorStop(1, '#262932');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(c, c, r, 0, Math.PI * 2);
  ctx.fill();

  if (style === 'tractor') {
    // Classic Swaraj heavy steel agricultural disc + red planetary hub
    ctx.fillStyle = rimCol;
    ctx.beginPath();
    ctx.arc(c, c, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(c, c, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    // Dish lug bolts
    ctx.fillStyle = '#334155';
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(c + Math.cos(a) * r * 0.52, c + Math.sin(a) * r * 0.52, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(c, c, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Cross-drilled brushed steel brake disc rotor inside alloy rim!
    if (style !== 'wire_spoke') {
      const rotorGrad = ctx.createRadialGradient(c, c, r * 0.22, c, c, r * 0.76);
      rotorGrad.addColorStop(0, '#333842');
      rotorGrad.addColorStop(0.55, '#9ca3af');
      rotorGrad.addColorStop(0.85, '#cbd5e1');
      rotorGrad.addColorStop(1, '#4b5563');
      ctx.fillStyle = rotorGrad;
      ctx.beginPath();
      ctx.arc(c, c, r * 0.74, 0, Math.PI * 2);
      ctx.fill();

      // Subtle brake rotor sweep lines
      ctx.strokeStyle = 'rgba(15,23,42,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c, c, r * 0.58, 0, Math.PI * 2);
      ctx.stroke();

      // Painted performance brake caliper (Brembo red/gold)
      ctx.strokeStyle = calCol;
      ctx.lineWidth = 26;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.arc(c, c, r * 0.58, -0.55, 0.55);
      ctx.stroke();
    }

    // Distinct NCR spokes per vehicle class
    ctx.save();
    ctx.translate(c, c);
    if (style === 'wire_spoke') {
      // Gleaming Royal Enfield Bullet / Splendor crossed stainless wire spokes
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 3.2;
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const twist = i % 2 === 0 ? 0.28 : -0.28;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
        ctx.lineTo(Math.cos(a + twist) * r * 0.94, Math.sin(a + twist) * r * 0.94);
        ctx.stroke();
      }
      ctx.fillStyle = '#9ca3af';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'chrome_multi') {
      // Luxury Fortuner / Endeavour / G-Wagon 10 twin-spokes
      ctx.strokeStyle = rimCol;
      ctx.lineCap = 'round';
      for (let i = 0; i < 5; i++) {
        const base = (i / 5) * Math.PI * 2;
        for (const off of [-0.14, 0.14]) {
          ctx.lineWidth = 14;
          ctx.beginPath();
          ctx.moveTo(Math.cos(base + off * 0.55) * r * 0.24, Math.sin(base + off * 0.55) * r * 0.24);
          ctx.lineTo(Math.cos(base + off) * r * 0.93, Math.sin(base + off) * r * 0.93);
          ctx.stroke();
        }
      }
    } else if (style === 'offroad') {
      // Rugged 6-spoke deep matte beadlock rim (Thar 4x4, Gypsy, Bolero)
      ctx.strokeStyle = rimCol;
      ctx.lineWidth = 24;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
        ctx.lineTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88);
        ctx.stroke();
      }
      // Bright silver beadlock outer bolt ring
      ctx.fillStyle = '#cbd5e1';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.91, Math.sin(a) * r * 0.91, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Sporty 5-spoke diamond-cut Y-alloy (GT-R, Dzire, Swift, Auto, Activa, Duke)
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 18;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2);
        ctx.lineTo(Math.cos(a) * r * 0.92, Math.sin(a) * r * 0.92);
        ctx.stroke();
        // Machined highlight edge
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.26, Math.sin(a) * r * 0.26);
        ctx.lineTo(Math.cos(a) * r * 0.88, Math.sin(a) * r * 0.88);
        ctx.stroke();
      }
    }

    // Center machined hub cap + 5 chrome lug nuts
    if (style !== 'wire_spoke') {
      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r * 0.31, Math.sin(a) * r * 0.31, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Outer machined rim edge ring
  ctx.strokeStyle = rimCol;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.arc(c, c, r * 0.94, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function getWheelAssets(): SharedWheelAssets {
  if (cachedWheelAssets) return cachedWheelAssets;
  // Normalized unit tire profile (outer R = 1, width = 1 along X)
  const innerR = 0.63;
  const bevel = 0.085;
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(innerR, -0.46),
    new THREE.Vector2(1 - bevel, -0.5),
    new THREE.Vector2(1, -0.5 + bevel),
    new THREE.Vector2(1, 0.5 - bevel),
    new THREE.Vector2(1 - bevel, 0.5),
    new THREE.Vector2(innerR, 0.46),
    new THREE.Vector2(innerR, -0.46),
  ];
  const tireGeo = new THREE.LatheGeometry(profile, 22);
  tireGeo.rotateZ(Math.PI / 2);

  const barrelGeo = new THREE.CylinderGeometry(innerR * 0.99, innerR * 0.99, 0.88, 18);
  barrelGeo.rotateZ(Math.PI / 2);

  const faceGeo = new THREE.CircleGeometry(innerR * 1.02, 22);

  const lipGeo = new THREE.TorusGeometry(innerR * 0.97, 0.042, 7, 22);
  lipGeo.rotateY(Math.PI / 2);

  cachedWheelAssets = {
    tireGeo,
    barrelGeo,
    faceGeo,
    lipGeo,
    tireMat: new THREE.MeshStandardMaterial({
      color: 0x111215,
      roughness: 0.88,
      metalness: 0.04,
    }),
    barrelMat: new THREE.MeshStandardMaterial({
      color: 0x090a0d,
      roughness: 0.72,
      metalness: 0.35,
    }),
    faceMats: new Map(),
    lipMats: new Map(),
  };
  return cachedWheelAssets;
}

/** Ultra-fast 4-draw-call photorealistic wheel (rounded tire + textured spoke/rotor/caliper face + chrome lip)! */
function createWheelMesh(
  radius: number,
  width: number,
  rimColor = 0xd4d4d8,
  style: WheelStyle = 'alloy',
  caliperColor = 0xdc2626,
): THREE.Group {
  const wheelGroup = new THREE.Group();
  const assets = getWheelAssets();
  const key = `${style}_${rimColor.toString(16)}_${caliperColor.toString(16)}`;
  let faceMat = assets.faceMats.get(key);
  if (!faceMat) {
    faceMat = new THREE.MeshStandardMaterial({
      map: buildWheelFaceTexture(style, rimColor, caliperColor),
      roughness: style === 'offroad' ? 0.42 : style === 'chrome_multi' ? 0.14 : 0.22,
      metalness: style === 'offroad' ? 0.58 : 0.88,
      envMapIntensity: 1.45,
    });
    assets.faceMats.set(key, faceMat);
  }
  const lipKey = `${style}_${rimColor.toString(16)}`;
  let lipMat = assets.lipMats.get(lipKey);
  if (!lipMat) {
    lipMat = new THREE.MeshStandardMaterial({
      color: rimColor,
      roughness: style === 'offroad' ? 0.44 : 0.12,
      metalness: style === 'offroad' ? 0.65 : 0.94,
      envMapIntensity: 1.5,
    });
    assets.lipMats.set(lipKey, lipMat);
  }

  // 1. Rounded Lathe Tire (scaled per wheel radius/width from shared GPU buffer)
  const tire = new THREE.Mesh(assets.tireGeo, assets.tireMat);
  tire.scale.set(width, radius, radius);
  tire.castShadow = true;
  tire.receiveShadow = true;
  wheelGroup.add(tire);

  // 2. Dark Inner Barrel
  const barrel = new THREE.Mesh(assets.barrelGeo, assets.barrelMat);
  barrel.scale.set(width, radius, radius);
  wheelGroup.add(barrel);

  // 3 & 4. Outer Left/Right High-Res Radial Spoke + Rotor + Caliper Faces
  const faceR = new THREE.Mesh(assets.faceGeo, faceMat);
  faceR.scale.setScalar(radius);
  faceR.rotation.y = Math.PI / 2;
  faceR.position.x = width * 0.455;
  wheelGroup.add(faceR);

  const faceL = new THREE.Mesh(assets.faceGeo, faceMat);
  faceL.scale.setScalar(radius);
  faceL.rotation.y = -Math.PI / 2;
  faceL.position.x = -width * 0.455;
  wheelGroup.add(faceL);

  return wheelGroup;
}

/**
 * Extrude a 2D side silhouette (in Z-Y space) across X with rounded bevels.
 * After rotateY(Math.PI / 2): shape.x > 0 maps to -Z (FRONT of vehicle), shape.x < 0 maps to +Z (REAR).
 */
function buildExtrudedProfileMesh(
  pointsZY: Array<[number, number]>,
  width: number,
  bevelSize: number,
  material: THREE.Material,
  bevelSegments = 3,
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(pointsZY[0][0], pointsZY[0][1]);
  for (let i = 1; i < pointsZY.length; i++) {
    shape.lineTo(pointsZY[i][0], pointsZY[i][1]);
  }
  shape.closePath();

  const innerDepth = Math.max(0.08, width - bevelSize * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize: bevelSize,
    bevelSegments,
    curveSegments: 8,
  });
  geo.rotateY(Math.PI / 2);
  geo.translate(-innerDepth * 0.5, 0, 0);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Add a curved wheel-arch fender flare + recessed dark inner well around each wheel. */
function addWheelArch(
  parent: THREE.Group,
  sideSign: -1 | 1,
  bodyHalfW: number,
  centerY: number,
  centerZ: number,
  wheelR: number,
  flareMat: THREE.Material,
  wellMat: THREE.Material,
  flareThickness = 0.08,
): void {
  const archR = wheelR + 0.095;
  // Curved outer fender arch (upper semi-circle facing outward along X)
  const flareGeo = new THREE.TorusGeometry(archR, flareThickness, 8, 16, Math.PI);
  flareGeo.rotateY(Math.PI / 2);
  const flare = new THREE.Mesh(flareGeo, flareMat);
  flare.position.set(sideSign * (bodyHalfW + flareThickness * 0.25), centerY, centerZ);
  flare.castShadow = true;
  parent.add(flare);

  // Dark inner wheel-well backing cylinder
  const wellGeo = new THREE.CylinderGeometry(archR + 0.01, archR + 0.01, 0.34, 14, 1, false, 0, Math.PI);
  wellGeo.rotateZ(Math.PI / 2);
  const well = new THREE.Mesh(wellGeo, wellMat);
  well.position.set(sideSign * (bodyHalfW - 0.14), centerY, centerZ);
  parent.add(well);
}

/** Add sculpted side-view mirror with stalk, cap, reflective glass, and amber turn strip. */
function addSideMirror(
  parent: THREE.Group,
  sideSign: -1 | 1,
  mountX: number,
  y: number,
  z: number,
  capMat: THREE.Material,
  stalkMat: THREE.Material,
  mirrorGlassMat: THREE.Material,
): void {
  const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.065), stalkMat);
  stalk.position.set(sideSign * (mountX + 0.06), y - 0.02, z);
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.125, 0.11), capMat);
  cap.position.set(sideSign * (mountX + 0.15), y + 0.01, z + 0.01);
  cap.castShadow = true;
  const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.095), mirrorGlassMat);
  lens.position.set(sideSign * (mountX + 0.15), y + 0.01, z + 0.066);
  parent.add(stalk, cap, lens);
}

/** Add HSRP license plate with crisp dark backing frame facing forward (-Z) or rear (+Z). */
function addLicensePlate(
  parent: THREE.Group,
  plateText: string,
  x: number,
  y: number,
  z: number,
  facingFront: boolean,
  plateW = 0.62,
  plateH = 0.15,
): void {
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  if (facingFront) holder.rotation.y = Math.PI;

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(plateW + 0.035, plateH + 0.03, 0.022),
    new THREE.MeshStandardMaterial({ color: 0x111216, roughness: 0.7 }),
  );
  holder.add(frame);

  let tex = plateTexCache.get(plateText);
  if (!tex) {
    tex = createLicensePlateTexture(plateText);
    plateTexCache.set(plateText, tex);
  }
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(plateW, plateH),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.05 }),
  );
  face.position.z = 0.012;
  holder.add(face);
  parent.add(holder);
}

/** Add flush side door seams, chrome/body pull handles, and lower door cladding. */
function addDoorDetails(
  parent: THREE.Group,
  bodyHalfW: number,
  lowY: number,
  highY: number,
  handleY: number,
  frontSeamZ: number,
  midSeamZ: number,
  rearSeamZ: number,
  handleMat: THREE.Material,
  seamMat: THREE.Material,
  claddingMat?: THREE.Material,
): void {
  const seamH = Math.max(0.2, highY - lowY);
  const seamY = (lowY + highY) * 0.5;
  for (const s of [-1, 1] as const) {
    const x = s * (bodyHalfW + 0.008);
    for (const sz of [frontSeamZ, midSeamZ, rearSeamZ]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.012, seamH, 0.018), seamMat);
      seam.position.set(x, seamY, sz);
      parent.add(seam);
    }
    const fHandle = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, 0.16), handleMat);
    fHandle.position.set(s * (bodyHalfW + 0.018), handleY, midSeamZ - 0.18);
    parent.add(fHandle);
    if (Math.abs(rearSeamZ - midSeamZ) > 0.45) {
      const rHandle = fHandle.clone();
      rHandle.position.z = rearSeamZ - 0.18;
      parent.add(rHandle);
    }
    if (claddingMat) {
      const clad = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.12, Math.abs(rearSeamZ - frontSeamZ) * 0.94),
        claddingMat,
      );
      clad.position.set(s * (bodyHalfW + 0.014), lowY + 0.08, (frontSeamZ + rearSeamZ) * 0.5);
      parent.add(clad);
    }
  }
}

/** Add twin or quad chrome exhaust tips beneath rear bumper. */
function addExhaustTips(
  parent: THREE.Group,
  rearZ: number,
  y: number,
  offsetsX: number[],
  chromeMat: THREE.Material,
  innerMat: THREE.Material,
  tipR = 0.046,
): void {
  const outerGeo = new THREE.CylinderGeometry(tipR, tipR, 0.16, 12);
  outerGeo.rotateX(Math.PI / 2);
  const innerGeo = new THREE.CylinderGeometry(tipR * 0.72, tipR * 0.72, 0.17, 10);
  innerGeo.rotateX(Math.PI / 2);
  for (const ox of offsetsX) {
    const outer = new THREE.Mesh(outerGeo, chromeMat);
    outer.position.set(ox, y, rearZ);
    const inner = new THREE.Mesh(innerGeo, innerMat);
    inner.position.set(ox, y, rearZ + 0.008);
    parent.add(outer, inner);
  }
}

/** Add sleek shark-fin roof antenna. */
function addSharkFinAntenna(parent: THREE.Group, y: number, z: number, mat: THREE.Material): void {
  const fin = buildExtrudedProfileMesh(
    [
      [0.09, 0],
      [-0.08, 0],
      [-0.09, 0.095],
      [0.01, 0.06],
    ],
    0.045,
    0.008,
    mat,
    2,
  );
  fin.position.set(0, y, z);
  parent.add(fin);
}

/** Add clean interior dashboard + RHD steering wheel + seats visible through tinted windows. */
function addCarInterior(
  parent: THREE.Group,
  floorY: number,
  frontZ: number,
  rearZ: number,
  seatW: number,
  darkMat: THREE.Material,
): void {
  const dash = new THREE.Mesh(new THREE.BoxGeometry(seatW * 2.75, 0.24, 0.34), darkMat);
  dash.position.set(0, floorY + 0.22, frontZ);
  parent.add(dash);

  // Indian Right-Hand Drive (+X side) steering wheel
  const steering = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.022, 6, 14), darkMat);
  steering.position.set(seatW * 0.85, floorY + 0.36, frontZ + 0.2);
  steering.rotation.x = 0.42;
  parent.add(steering);

  for (const sx of [-seatW * 0.82, seatW * 0.82]) {
    const fSeat = new THREE.Mesh(new THREE.BoxGeometry(seatW * 0.9, 0.56, 0.14), darkMat);
    fSeat.position.set(sx, floorY + 0.34, frontZ + 0.62);
    fSeat.rotation.x = -0.14;
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(seatW * 0.44, 0.18, 0.1), darkMat);
    headrest.position.set(sx, floorY + 0.69, frontZ + 0.67);
    parent.add(fSeat, headrest);
  }
  const bench = new THREE.Mesh(new THREE.BoxGeometry(seatW * 2.5, 0.48, 0.14), darkMat);
  bench.position.set(0, floorY + 0.3, rearZ);
  bench.rotation.x = -0.1;
  parent.add(bench);
}

/** Add an iconic LED Halo ring + inner projector headlamp (Thar, G-Wagon, Gypsy upgrades). */
function addHaloHeadlamp(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  outerR: number,
  bezelMat: THREE.Material,
  drlMat: THREE.Material,
  lensMat: THREE.Material,
): void {
  const bezel = new THREE.Mesh(
    new THREE.CylinderGeometry(outerR * 1.16, outerR * 1.16, 0.06, 18).rotateX(Math.PI / 2),
    bezelMat,
  );
  bezel.position.set(x, y, z);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(outerR * 0.92, outerR * 0.13, 8, 22), drlMat);
  halo.position.set(x, y, z - 0.032);
  const proj = new THREE.Mesh(
    new THREE.CylinderGeometry(outerR * 0.52, outerR * 0.52, 0.04, 14).rotateX(Math.PI / 2),
    lensMat,
  );
  proj.position.set(x, y, z - 0.025);
  parent.add(bezel, halo, proj);
}

export function buildVehicleRig(
  spec: VehicleSpec,
  shadowTex: THREE.Texture,
  colorOverride?: string,
  nameLabel?: string,
): VehicleRig {
  const group = new THREE.Group();
  group.add(makeContactShadow(shadowTex, spec.width * 1.5, spec.length * 1.2));

  const chassisGroup = new THREE.Group();
  group.add(chassisGroup);

  const proceduralChassis = new THREE.Group();
  chassisGroup.add(proceduralChassis);

  const proceduralWheelGroup = new THREE.Group();
  group.add(proceduralWheelGroup);

  const customSlot = new THREE.Group();
  chassisGroup.add(customSlot);

  const primaryHex = colorOverride ?? spec.primaryColor;
  // Showroom-grade automotive clearcoat PBR paint (catches sharp sky-to-horizon reflections!)
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: primaryHex,
    roughness: 0.16,
    metalness: 0.68,
    clearcoat: 1.0,
    clearcoatRoughness: 0.045,
    envMapIntensity: 1.48,
  });
  const matteTrimMat = new THREE.MeshStandardMaterial({
    color: 0x16171b,
    roughness: 0.84,
    metalness: 0.1,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: spec.secondaryColor,
    roughness: 0.42,
    metalness: 0.35,
  });
  const darkInteriorMat = new THREE.MeshStandardMaterial({
    color: 0x131418,
    roughness: 0.86,
  });
  const seamMat = new THREE.MeshStandardMaterial({
    color: 0x050507,
    roughness: 0.9,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x060d18,
    roughness: 0.035,
    metalness: 0.42,
    opacity: 0.78,
    transparent: true,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.85,
  });
  const mirrorGlassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.04,
    metalness: 0.98,
    envMapIntensity: 1.6,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe8edf3,
    roughness: 0.09,
    metalness: 0.96,
    envMapIntensity: 1.65,
  });
  const silverSkidMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.28,
    metalness: 0.82,
    envMapIntensity: 1.25,
  });
  const grilleMeshMat = new THREE.MeshStandardMaterial({
    color: 0x0e0f12,
    roughness: 0.7,
    metalness: 0.45,
  });
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });
  const redShackleMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.35,
    metalness: 0.4,
  });
  const headlights = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xfff8dc,
    emissiveIntensity: 0.85,
    roughness: 0.1,
  });
  const drlWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 1.15,
    roughness: 0.08,
  });
  const taillights = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.72,
    roughness: 0.2,
  });

  const wheels: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Group[] = [];

  const addFourWheels = (
    trackHalfW: number,
    frontZ: number,
    rearZ: number,
    wheelW = 0.28,
    style: WheelStyle = 'alloy',
    rimColor = 0xd4d4d8,
    caliperColor?: number,
  ) => {
    const positions: Array<[number, number, boolean]> = [
      [-trackHalfW, frontZ, true],
      [trackHalfW, frontZ, true],
      [-trackHalfW, rearZ, false],
      [trackHalfW, rearZ, false],
    ];
    for (const [wx, wz, isFront] of positions) {
      const steerPivot = new THREE.Group();
      steerPivot.position.set(wx, spec.wheelRadius, wz);
      const wheel = createWheelMesh(spec.wheelRadius, wheelW, rimColor, style, caliperColor);
      steerPivot.add(wheel);
      proceduralWheelGroup.add(steerPivot);
      wheels.push(wheel);
      if (isFront) frontSteerPivots.push(steerPivot);
    }
  };

  let policeLightRed: THREE.MeshStandardMaterial | undefined;
  let policeLightBlue: THREE.MeshStandardMaterial | undefined;

  const kind: VehicleKind = spec.kind;
  const wr = spec.wheelRadius;

  // ===========================================================================
  // 1. MAHINDRA THAR 4x4 (Kala Sher — HR 26 DK 0001)
  // ===========================================================================
  if (kind === 'suv_thar') {
    const bodyW = 1.62;
    const halfBodyW = bodyW * 0.5;
    // Lower sculpted beltline tub (separate from hardtop roof so greenhouse looks razor sharp!)
    const lowerProfile: Array<[number, number]> = [
      [1.82, wr + 0.04],
      [1.92, wr + 0.24],
      [1.88, wr + 0.72],
      [0.72, wr + 0.76],
      [-1.78, wr + 0.76],
      [-1.88, wr + 0.66],
      [-1.9, wr + 0.08],
    ];
    proceduralChassis.add(buildExtrudedProfileMesh(lowerProfile, bodyW, 0.055, bodyMat));

    // Sculpted raised power-bulge bonnet with classic hood latches
    const bulge = buildExtrudedProfileMesh(
      [
        [1.76, wr + 0.74],
        [1.56, wr + 0.82],
        [0.76, wr + 0.83],
        [0.7, wr + 0.74],
      ],
      1.02,
      0.03,
      bodyMat,
    );
    proceduralChassis.add(bulge);
    for (const lx of [-0.66, 0.66]) {
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.14), matteTrimMat);
      latch.position.set(lx, wr + 0.68, -1.68);
      proceduralChassis.add(latch);
    }

    // Separate textured matte-black hardtop cabin shell + flush A/B/C pillars
    const cabinProfile: Array<[number, number]> = [
      [0.64, wr + 0.74],
      [0.42, wr + 1.4],
      [-1.76, wr + 1.4],
      [-1.84, wr + 0.74],
    ];
    proceduralChassis.add(buildExtrudedProfileMesh(cabinProfile, 1.56, 0.04, matteTrimMat));

    // Tinted flush raked front windshield + side windows + rear glass (proud by 1.5cm only!)
    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.56, 0.04), glassMat);
    ws.position.set(0, wr + 1.07, -0.56);
    ws.rotation.x = -0.34;
    proceduralChassis.add(ws);
    for (const wx of [-0.3, 0.3]) {
      const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.02), matteTrimMat);
      wiper.position.set(wx, wr + 0.88, -0.66);
      wiper.rotation.z = 0.24;
      proceduralChassis.add(wiper);
    }
    for (const s of [-1, 1] as const) {
      // Front door window + rear quarter glass separated by crisp B-pillar
      const winF = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.48, 0.78), glassMat);
      winF.position.set(s * 0.785, wr + 1.09, -0.02);
      const winR = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.48, 0.98), glassMat);
      winR.position.set(s * 0.785, wr + 1.09, 1.05);
      proceduralChassis.add(winF, winR);
    }
    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.48, 0.035), glassMat);
    rearGlass.position.set(0, wr + 1.09, 1.83);
    proceduralChassis.add(rearGlass);

    // Interior seats & RHD steering wheel
    addCarInterior(proceduralChassis, wr + 0.48, -0.32, 0.98, 0.42, darkInteriorMat);

    // Curved matte fender flares + hollowed dark wheel wells + side footsteps
    for (const s of [-1, 1] as const) {
      addWheelArch(proceduralChassis, s, halfBodyW, wr + 0.02, -1.28, wr, matteTrimMat, seamMat, 0.105);
      addWheelArch(proceduralChassis, s, halfBodyW, wr + 0.02, 1.28, wr, matteTrimMat, seamMat, 0.105);
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.055, 1.56), matteTrimMat);
      step.position.set(s * (halfBodyW + 0.14), wr - 0.06, 0.0);
      const stepLip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 1.5), silverSkidMat);
      stepLip.position.set(s * (halfBodyW + 0.24), wr - 0.05, 0.0);
      proceduralChassis.add(step, stepLip);
      // Exposed classic Thar door hinges
      for (const hy of [wr + 0.36, wr + 0.62]) {
        const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.055, 0.09), matteTrimMat);
        hinge.position.set(s * (halfBodyW + 0.06), hy, -0.45);
        proceduralChassis.add(hinge);
      }
    }
    addDoorDetails(proceduralChassis, halfBodyW + 0.05, wr + 0.08, wr + 0.72, wr + 0.62, -0.52, 0.42, 0.44, matteTrimMat, seamMat);

    // Raised off-road Snorkel on left A-pillar
    const snorkelRun = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.045, 0.68, 8).rotateX(Math.PI / 2),
      matteTrimMat,
    );
    snorkelRun.position.set(-halfBodyW - 0.08, wr + 0.68, -0.96);
    const snorkelUp = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.76, 8), matteTrimMat);
    snorkelUp.position.set(-halfBodyW - 0.08, wr + 1.04, -0.62);
    snorkelUp.rotation.x = -0.3;
    const snorkelCap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.14), matteTrimMat);
    snorkelCap.position.set(-halfBodyW - 0.08, wr + 1.42, -0.5);
    proceduralChassis.add(snorkelRun, snorkelUp, snorkelCap);

    // Roof rack + slim LED off-road lightbar
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.05, 1.92), matteTrimMat);
    rack.position.set(0, wr + 1.47, 0.72);
    proceduralChassis.add(rack);
    for (const rx of [-0.68, 0.68]) {
      const sideBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 1.92), matteTrimMat);
      sideBar.position.set(rx, wr + 1.5, 0.72);
      proceduralChassis.add(sideBar);
    }
    const ledHousing = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.085, 0.11), matteTrimMat);
    ledHousing.position.set(0, wr + 1.49, -0.4);
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.048, 0.025), drlWhiteMat);
    ledStrip.position.set(0, wr + 1.49, -0.46);
    proceduralChassis.add(ledHousing, ledStrip);

    // Aggressive front steel bumper + bullbar loop + skid plate + red tow shackles
    const fBumper = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.22, 0.26), matteTrimMat);
    fBumper.position.set(0, wr + 0.14, -1.97);
    fBumper.castShadow = true;
    const skid = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.2, 0.14), silverSkidMat);
    skid.position.set(0, wr + 0.02, -1.96);
    skid.rotation.x = 0.48;
    const bullBar = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.032, 8, 16, Math.PI),
      chromeMat,
    );
    bullBar.position.set(0, wr + 0.25, -2.06);
    proceduralChassis.add(fBumper, skid, bullBar);
    for (const sx of [-0.52, 0.52]) {
      const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.015, 6, 12), redShackleMat);
      shackle.position.set(sx, wr + 0.1, -2.11);
      proceduralChassis.add(shackle);
    }

    // Recessed 7-slot Thar Grille + Glowing Halo Ring DRL Headlamps + Fender Turn Signals
    const grilleBg = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.06), grilleMeshMat);
    grilleBg.position.set(0, wr + 0.48, -1.91);
    proceduralChassis.add(grilleBg);
    for (let s = -3; s <= 3; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.09), matteTrimMat);
      slat.position.set(s * 0.14, wr + 0.48, -1.925);
      const chromeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.025, 0.095), chromeMat);
      chromeTrim.position.set(s * 0.14, wr + 0.65, -1.925);
      proceduralChassis.add(slat, chromeTrim);
    }
    for (const hx of [-0.66, 0.66]) {
      addHaloHeadlamp(proceduralChassis, hx, wr + 0.48, -1.92, 0.145, matteTrimMat, drlWhiteMat, headlights);
      const fog = new THREE.Mesh(
        new THREE.CylinderGeometry(0.058, 0.058, 0.05, 10).rotateX(Math.PI / 2),
        headlights,
      );
      fog.position.set(hx * 1.15, wr + 0.14, -2.1);
      const blink = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.04), amberMat);
      blink.position.set(hx * 1.24, wr + 0.31, -1.85);
      proceduralChassis.add(fog, blink);
    }

    // Side mirrors
    for (const s of [-1, 1] as const) {
      addSideMirror(proceduralChassis, s, halfBodyW + 0.04, wr + 0.88, -0.5, matteTrimMat, matteTrimMat, mirrorGlassMat);
    }

    // Rear spare wheel (offroad tread!), LED taillights, hinges & dual exhaust
    const spare = createWheelMesh(0.42, 0.25, 0x27272a, 'offroad', 0xdc2626);
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0.08, wr + 0.68, 2.02);
    proceduralChassis.add(spare);

    for (const tx of [-0.74, 0.74]) {
      const tlFrame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.06), matteTrimMat);
      tlFrame.position.set(tx, wr + 0.5, 1.92);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.04), taillights);
      tl.position.set(tx, wr + 0.5, 1.945);
      proceduralChassis.add(tlFrame, tl);
    }
    addExhaustTips(proceduralChassis, 1.95, wr + 0.08, [-0.56, 0.56], chromeMat, seamMat, 0.048);

    const rBumper = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.2, 0.22), matteTrimMat);
    rBumper.position.set(0, wr + 0.14, 1.94);
    proceduralChassis.add(rBumper);

    addLicensePlate(proceduralChassis, 'HR 26 DK 0001', 0, wr + 0.15, -2.11, true, 0.64, 0.15);
    addLicensePlate(proceduralChassis, 'HR 26 DK 0001', -0.52, wr + 0.16, 2.06, false, 0.62, 0.15);

    addFourWheels(0.92, -1.28, 1.28, 0.32, 'offroad', 0x27272a, 0xdc2626);
  }

  // ===========================================================================
  // 2. MARUTI GYPSY KING (Olive Canvas Soft-Top — DL 3C GY 0047)
  // ===========================================================================
  else if (kind === 'vip_gypsy') {
    const oliveMat = new THREE.MeshStandardMaterial({
      color: colorOverride ?? 0x676b4b,
      roughness: 0.76,
      metalness: 0.14,
      envMapIntensity: 0.65,
    });
    const canvasMat = new THREE.MeshStandardMaterial({
      color: 0xc8bd99,
      roughness: 0.94,
      metalness: 0.0,
    });
    const canvasTrimMat = new THREE.MeshStandardMaterial({
      color: 0xa69a77,
      roughness: 0.96,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      color: 0x22231e,
      roughness: 0.62,
      metalness: 0.58,
    });

    const bodyW = 1.54;
    const halfBodyW = bodyW * 0.5;
    const tubProfile: Array<[number, number]> = [
      [1.76, wr + 0.06],
      [1.82, wr + 0.56],
      [0.64, wr + 0.64],
      [0.42, wr + 0.56],
      [-1.72, wr + 0.56],
      [-1.78, wr + 0.06],
    ];
    proceduralChassis.add(buildExtrudedProfileMesh(tubProfile, bodyW, 0.045, oliveMat));

    // Curved wheel arches
    for (const s of [-1, 1] as const) {
      addWheelArch(proceduralChassis, s, halfBodyW, wr + 0.02, -1.22, wr, steelMat, seamMat, 0.08);
      addWheelArch(proceduralChassis, s, halfBodyW, wr + 0.02, 1.18, wr, steelMat, seamMat, 0.08);
    }

    // Upright flat windshield frame + glass + wipers
    const wsFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.58, 0.075), oliveMat);
    wsFrame.position.set(0, wr + 0.92, -0.58);
    wsFrame.rotation.x = 0.14;
    const wsGlass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.44, 0.09), glassMat);
    wsGlass.position.set(0, wr + 0.92, -0.58);
    wsGlass.rotation.x = 0.14;
    proceduralChassis.add(wsFrame, wsGlass);
    for (const wx of [-0.3, 0.3]) {
      const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.025), steelMat);
      wiper.position.set(wx, wr + 0.78, -0.64);
      wiper.rotation.z = 0.28;
      proceduralChassis.add(wiper);
    }

    // Cream-khaki canvas soft-top with ribbed bows & open sides
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.14, 2.28), canvasMat);
    roof.position.set(0, wr + 1.26, 0.56);
    roof.castShadow = true;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.08, 2.16), canvasMat);
    crown.position.set(0, wr + 1.35, 0.56);
    proceduralChassis.add(roof, crown);
    for (const rz of [-0.26, 0.54, 1.34]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.04, 0.065), canvasTrimMat);
      rib.position.set(0, wr + 1.38, rz);
      proceduralChassis.add(rib);
    }
    const rearFlap = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.72, 0.1), canvasMat);
    rearFlap.position.set(0, wr + 0.9, 1.66);
    const rearWin = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.12), glassMat);
    rearWin.position.set(0, wr + 0.92, 1.66);
    proceduralChassis.add(rearFlap, rearWin);

    for (const s of [-1, 1] as const) {
      const midP = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.74, 8), steelMat);
      midP.position.set(s * 0.71, wr + 0.9, 0.45);
      const rearP = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.74, 8), steelMat);
      rearP.position.set(s * 0.71, wr + 0.9, 1.62);
      const valance = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 2.28), canvasTrimMat);
      valance.position.set(s * 0.78, wr + 1.18, 0.56);
      proceduralChassis.add(midP, rearP, valance);
      addSideMirror(proceduralChassis, s, halfBodyW, wr + 0.86, -0.58, steelMat, steelMat, mirrorGlassMat);
    }

    addCarInterior(proceduralChassis, wr + 0.32, -0.32, 0.95, 0.4, darkInteriorMat);

    // 7-slot olive grille & round classic bezel lamps + tubular bumper
    const grilleBg = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.42, 0.06), grilleMeshMat);
    grilleBg.position.set(0, wr + 0.36, -1.81);
    proceduralChassis.add(grilleBg);
    for (let s = -3; s <= 3; s++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.08), oliveMat);
      bar.position.set(s * 0.13, wr + 0.36, -1.82);
      proceduralChassis.add(bar);
    }
    for (const hx of [-0.6, 0.6]) {
      addHaloHeadlamp(proceduralChassis, hx, wr + 0.38, -1.83, 0.125, steelMat, chromeMat, headlights);
      const blink = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.055, 0.05), amberMat);
      blink.position.set(hx, wr + 0.18, -1.85);
      proceduralChassis.add(blink);
    }
    const fBump = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.16, 0.18), steelMat);
    fBump.position.set(0, wr + 0.08, -1.89);
    const barTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, 1.06, 8).rotateZ(Math.PI / 2),
      steelMat,
    );
    barTop.position.set(0, wr + 0.44, -1.97);
    for (const bx of [-0.46, 0.46]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.36, 8), steelMat);
      leg.position.set(bx, wr + 0.26, -1.96);
      proceduralChassis.add(leg);
    }
    const rBump = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.15, 0.16), steelMat);
    rBump.position.set(0, wr + 0.08, 1.82);
    proceduralChassis.add(fBump, barTop, rBump);

    const spare = createWheelMesh(0.39, 0.22, 0x4f533c, 'offroad');
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, wr + 0.56, 1.89);
    proceduralChassis.add(spare);

    for (const tx of [-0.62, 0.62]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.06), taillights);
      tl.position.set(tx, wr + 0.36, 1.79);
      proceduralChassis.add(tl);
    }

    addLicensePlate(proceduralChassis, 'DL 3C GY 0047', 0, wr + 0.09, -1.99, true, 0.58, 0.14);
    addLicensePlate(proceduralChassis, 'DL 3C GY 0047', -0.46, wr + 0.16, 1.91, false, 0.56, 0.14);

    addFourWheels(0.84, -1.22, 1.18, 0.28, 'offroad', 0x4b4f3b, 0x374151);
  }

  // ===========================================================================
  // 3. AUTO-RICKSHAW & E-RICKSHAW (Delhi CNG / Tuktuk)
  // ===========================================================================
  else if (kind === 'auto_rickshaw' || kind === 'e_rickshaw') {
    const isElectric = kind === 'e_rickshaw';
    const lowerMat = new THREE.MeshPhysicalMaterial({
      color: isElectric ? 0x0284c7 : 0x15803d,
      roughness: 0.24,
      metalness: 0.38,
      clearcoat: 0.85,
      envMapIntensity: 1.15,
    });
    const bandMat = new THREE.MeshPhysicalMaterial({
      color: isElectric ? 0xf8fafc : 0xfacc15,
      roughness: 0.24,
      metalness: 0.28,
      clearcoat: 0.8,
      envMapIntensity: 1.1,
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: isElectric ? 0x0369a1 : 0x1c1917,
      roughness: 0.88,
    });

    const autoBody: Array<[number, number]> = [
      [1.18, wr + 0.06],
      [1.22, wr + 0.56],
      [0.64, wr + 0.66],
      [0.6, wr + 0.38],
      [-1.12, wr + 0.38],
      [-1.18, wr + 0.06],
    ];
    proceduralChassis.add(buildExtrudedProfileMesh(autoBody, 1.24, 0.045, lowerMat));

    const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.26, 1.72), bandMat);
    skirt.position.set(0, wr + 0.52, 0.26);
    proceduralChassis.add(skirt);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.52, 0.05), glassMat);
    windshield.position.set(0, wr + 0.92, -0.82);
    windshield.rotation.x = 0.24;
    proceduralChassis.add(windshield);
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.025), matteTrimMat);
    wiper.position.set(0, wr + 0.78, -0.89);
    wiper.rotation.z = 0.35;
    proceduralChassis.add(wiper);

    const canopyProfile: Array<[number, number]> = [
      [0.86, wr + 1.18],
      [0.68, wr + 1.4],
      [-1.08, wr + 1.4],
      [-1.16, wr + 0.72],
      [-0.95, wr + 0.72],
      [-0.92, wr + 1.2],
    ];
    proceduralChassis.add(buildExtrudedProfileMesh(canopyProfile, 1.28, 0.035, canopyMat));

    // Side passenger safety metal rails + front mudguard + driver handlebar
    for (const s of [-1, 1] as const) {
      const grab = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.05, 8), chromeMat);
      grab.position.set(s * 0.62, wr + 0.92, 0.05);
      grab.rotation.z = s * 0.06;
      const railH = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.92, 8).rotateX(Math.PI / 2),
        chromeMat,
      );
      railH.position.set(s * 0.62, wr + 0.68, 0.45);
      proceduralChassis.add(grab, railH);
      const blink = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.06), amberMat);
      blink.position.set(s * 0.46, wr + 0.48, -1.23);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.05), taillights);
      tl.position.set(s * 0.44, wr + 0.36, 1.2);
      proceduralChassis.add(blink, tl);
      addSideMirror(proceduralChassis, s, 0.56, wr + 0.88, -0.78, matteTrimMat, chromeMat, mirrorGlassMat);
    }

    const headLamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.115, 0.07, 14).rotateX(Math.PI / 2),
      headlights,
    );
    headLamp.position.set(0, wr + 0.48, -1.24);
    const hlRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 16), chromeMat);
    hlRing.position.set(0, wr + 0.48, -1.27);
    proceduralChassis.add(headLamp, hlRing);

    addLicensePlate(proceduralChassis, isElectric ? 'DL 1E R 4421' : 'DL 1R T 8821', 0, wr + 0.18, 1.21, false, 0.44, 0.12);

    const rimTint = isElectric ? 0xe2e8f0 : 0xfacc15;
    const frontPivot = new THREE.Group();
    frontPivot.position.set(0, wr, -0.95);
    const fWheel = createWheelMesh(wr, 0.17, rimTint, 'alloy');
    frontPivot.add(fWheel);
    group.add(frontPivot);
    wheels.push(fWheel);
    frontSteerPivots.push(frontPivot);

    for (const rx of [-0.62, 0.62]) {
      const rp = new THREE.Group();
      rp.position.set(rx, wr, 0.85);
      const rw = createWheelMesh(wr, 0.17, rimTint, 'alloy');
      rp.add(rw);
      group.add(rp);
      wheels.push(rw);
    }
  }

  // ===========================================================================
  // 4. TWO-WHEELERS: ROYAL ENFIELD BULLET 350, KTM DUKE 390, SPLENDOR+, ACTIVA
  // ===========================================================================
  else if (kind === 'motorcycle' || kind === 'scooter' || kind === 'splendor' || kind === 'ktm_duke') {
    const isScooter = kind === 'scooter';
    const isDuke = kind === 'ktm_duke';
    const isBullet = kind === 'motorcycle';
    const isSplendor = kind === 'splendor';
    const crankcaseMat = new THREE.MeshStandardMaterial({
      color: isBullet ? 0x3b3f46 : 0x22252b,
      roughness: 0.28,
      metalness: 0.84,
      envMapIntensity: 1.35,
    });
    const leatherMat = new THREE.MeshStandardMaterial({
      color: isBullet ? 0x451a03 : 0x18181b,
      roughness: 0.72,
    });

    if (isScooter) {
      // Sleek stepped-floorboard Honda Activa 125 silhouette
      const apron = buildExtrudedProfileMesh(
        [
          [0.86, wr + 0.08],
          [0.9, wr + 0.56],
          [0.64, wr + 0.84],
          [0.44, wr + 0.76],
          [0.44, wr + 0.1],
        ],
        0.54,
        0.055,
        bodyMat,
      );
      const floor = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.62), matteTrimMat);
      floor.position.set(0, wr + 0.12, 0.05);
      const rearBody = buildExtrudedProfileMesh(
        [
          [0.08, wr + 0.12],
          [-0.08, wr + 0.54],
          [-0.84, wr + 0.58],
          [-0.9, wr + 0.22],
          [-0.45, wr + 0.12],
        ],
        0.52,
        0.06,
        bodyMat,
      );
      const chromeV = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.04), chromeMat);
      chromeV.position.set(0, wr + 0.52, -0.89);
      const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.52, 6, 10), leatherMat);
      seat.rotation.x = Math.PI / 2;
      seat.position.set(0, wr + 0.58, 0.34);
      const grab = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 6, 12, Math.PI), chromeMat);
      grab.rotation.x = Math.PI / 2;
      grab.position.set(0, wr + 0.6, 0.78);
      const exhaust = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.058, 0.56, 10).rotateX(Math.PI / 2 - 0.12),
        matteTrimMat,
      );
      exhaust.position.set(0.24, wr + 0.18, 0.52);
      const heatShield = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.08, 0.38),
        chromeMat,
      );
      heatShield.position.set(0.29, wr + 0.18, 0.5);
      proceduralChassis.add(apron, floor, rearBody, chromeV, seat, grab, exhaust, heatShield);
    } else {
      // Backbone tube frame
      const frame = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.065, spec.length * 0.52, 10).rotateX(Math.PI / 2),
        isDuke ? bodyMat : matteTrimMat,
      );
      frame.position.set(0, wr + 0.36, 0.0);
      proceduralChassis.add(frame);

      // Sculpted tank: Bullet teardrop w/ chrome knee panels OR Duke sharp shrouds OR Splendor commuter
      const tankProfile: Array<[number, number]> = isBullet
        ? [
            [0.54, wr + 0.58],
            [0.36, wr + 0.76],
            [0.02, wr + 0.74],
            [-0.18, wr + 0.54],
            [0.44, wr + 0.5],
          ]
        : isDuke
          ? [
              [0.58, wr + 0.54],
              [0.38, wr + 0.8],
              [-0.08, wr + 0.7],
              [-0.22, wr + 0.52],
              [0.44, wr + 0.46],
            ]
          : [
              [0.5, wr + 0.56],
              [0.32, wr + 0.72],
              [-0.1, wr + 0.68],
              [-0.18, wr + 0.5],
              [0.44, wr + 0.48],
            ];
      const tank = buildExtrudedProfileMesh(
        tankProfile,
        isDuke ? 0.42 : 0.34,
        0.045,
        isBullet ? bodyMat : bodyMat,
      );
      proceduralChassis.add(tank);

      if (isBullet) {
        // Iconic chrome tank side badges + black rubber knee pads!
        for (const s of [-1, 1] as const) {
          const badge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.11, 0.34), chromeMat);
          badge.position.set(s * 0.175, wr + 0.64, -0.2);
          const kneePad = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.1, 0.2), matteTrimMat);
          kneePad.position.set(s * 0.178, wr + 0.61, 0.01);
          proceduralChassis.add(badge, kneePad);
        }
        // Chrome leg crash guard
        const guard = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.02, 8, 16), chromeMat);
        guard.scale.set(1.22, 0.85, 1);
        guard.position.set(0, wr + 0.34, -0.34);
        proceduralChassis.add(guard);
      }

      if (isDuke) {
        // Exposed bright-orange KTM trellis frame bars
        for (const s of [-1, 1] as const) {
          const barA = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.68, 6), bodyMat);
          barA.rotation.x = 1.15;
          barA.position.set(s * 0.16, wr + 0.45, -0.1);
          const barB = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 6), bodyMat);
          barB.rotation.x = 1.95;
          barB.position.set(s * 0.16, wr + 0.34, -0.02);
          proceduralChassis.add(barA, barB);
        }
      }

      // Split touring seat (Bullet/Duke) or commuter bench (Splendor)
      const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, isDuke ? 0.32 : 0.58, 6, 10), leatherMat);
      seat.rotation.x = Math.PI / 2;
      seat.position.set(0, wr + 0.53, 0.28);
      proceduralChassis.add(seat);
      if (isDuke || isBullet) {
        const pillion = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.105, 0.24, 6, 10).rotateX(Math.PI / 2),
          leatherMat,
        );
        pillion.position.set(0, wr + (isDuke ? 0.64 : 0.55), 0.62);
        proceduralChassis.add(pillion);
      }

      // Detailed Air-Cooled Finned Engine Block (Royal Enfield Bullet signature!)
      const crankcase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.145, 0.145, 0.28, 12).rotateZ(Math.PI / 2),
        crankcaseMat,
      );
      crankcase.position.set(0, wr + 0.19, -0.06);
      proceduralChassis.add(crankcase);
      const cylCore = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.26, 10), crankcaseMat);
      cylCore.position.set(0, wr + 0.37, -0.1);
      cylCore.rotation.x = 0.16;
      proceduralChassis.add(cylCore);
      const finCount = isBullet ? 6 : 4;
      for (let f = 0; f < finCount; f++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.2), chromeMat);
        fin.position.set(0, wr + 0.29 + f * 0.036, -0.09 - f * 0.005);
        fin.rotation.x = 0.16;
        proceduralChassis.add(fin);
      }

      // Exhaust pipe: Bullet long chrome pea-shooter silencer vs Duke upswept stubby
      const exhaust = new THREE.Mesh(
        new THREE.CylinderGeometry(
          isBullet ? 0.044 : 0.04,
          isBullet ? 0.056 : 0.052,
          isDuke ? 0.72 : 1.18,
          12,
        ).rotateX(isDuke ? Math.PI / 2 - 0.26 : Math.PI / 2),
        isDuke ? matteTrimMat : chromeMat,
      );
      exhaust.position.set(0.22, wr + (isDuke ? 0.3 : 0.17), 0.38);
      proceduralChassis.add(exhaust);

      // Splendor rear chrome luggage rack
      if (isSplendor) {
        const rack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.36), chromeMat);
        rack.position.set(0, wr + 0.62, 0.78);
        proceduralChassis.add(rack);
      }
      // Twin rear coil springs
      for (const s of [-1, 1] as const) {
        const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.44, 8), chromeMat);
        shock.position.set(s * 0.15, wr + 0.28, spec.length * 0.26);
        shock.rotation.x = -0.34;
        proceduralChassis.add(shock);
      }
    }

    // Twin front telescopic forks (USD gold on KTM Duke, gleaming chrome on Bullet/Splendor/Activa!)
    const forkMat = isDuke ? amberMat : chromeMat;
    for (const s of [-1, 1] as const) {
      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.026, 0.74, 8), forkMat);
      fork.position.set(s * 0.105, wr + 0.42, -spec.length * 0.34);
      fork.rotation.x = 0.28;
      proceduralChassis.add(fork);
    }

    // Handlebar, grips, speedo pods & twin rear-view mirrors
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.02, 0.02, 0.76, 8).rotateZ(Math.PI / 2),
      chromeMat,
    );
    handle.position.set(0, wr + (isScooter ? 0.84 : 0.82), -spec.length * 0.26);
    proceduralChassis.add(handle);
    for (const s of [-1, 1] as const) {
      const grip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.026, 0.14, 8).rotateZ(Math.PI / 2),
        matteTrimMat,
      );
      grip.position.set(s * 0.34, wr + (isScooter ? 0.84 : 0.82), -spec.length * 0.26);
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), chromeMat);
      stalk.position.set(s * 0.28, wr + 0.92, -spec.length * 0.25);
      stalk.rotation.z = -s * 0.35;
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, 0.02, 10).rotateX(Math.PI / 2),
        chromeMat,
      );
      m.position.set(s * 0.32, wr + 1.0, -spec.length * 0.25);
      proceduralChassis.add(grip, stalk, m);
    }

    // Classic Bullet chrome headlamp nacelle cowl + halo vs Duke split LED
    if (isDuke) {
      const mask = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.14), matteTrimMat);
      mask.position.set(0, wr + 0.66, -spec.length * 0.4);
      const splitL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.16, 0.04), drlWhiteMat);
      splitL.position.set(-0.065, wr + 0.66, -spec.length * 0.435);
      const splitR = splitL.clone();
      splitR.position.x = 0.065;
      proceduralChassis.add(mask, splitL, splitR);
    } else {
      addHaloHeadlamp(
        proceduralChassis,
        0,
        wr + (isScooter ? 0.78 : 0.66),
        -spec.length * (isScooter ? 0.36 : 0.4),
        isScooter ? 0.09 : 0.105,
        chromeMat,
        drlWhiteMat,
        headlights,
      );
    }

    // Curved front & rear fenders
    const frontFender = new THREE.Mesh(
      new THREE.CylinderGeometry(wr + 0.055, wr + 0.055, 0.16, 14, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
      bodyMat,
    );
    frontFender.rotation.z = Math.PI / 2;
    frontFender.position.set(0, wr + 0.02, -spec.length * 0.38);
    const rearFender = new THREE.Mesh(
      new THREE.CylinderGeometry(wr + 0.06, wr + 0.06, 0.18, 14, 1, true, -Math.PI * 0.2, Math.PI * 0.72),
      bodyMat,
    );
    rearFender.rotation.z = Math.PI / 2;
    rearFender.position.set(0, wr + 0.04, spec.length * 0.34);
    const tailLamp = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.06), taillights);
    tailLamp.position.set(0, wr + 0.56, spec.length * 0.46);
    proceduralChassis.add(frontFender, rearFender, tailLamp);

    addLicensePlate(
      proceduralChassis,
      isBullet ? 'HR 26 RE 0350' : isDuke ? 'DL 3S DK 0390' : isSplendor ? 'HR 13 SP 9901' : 'DL 9S AC 1250',
      0,
      wr + 0.38,
      spec.length * 0.48,
      false,
      0.32,
      0.1,
    );

    const wStyle: WheelStyle = isBullet || isSplendor ? 'wire_spoke' : 'alloy';
    const rimTint = isDuke ? 0xea580c : 0xe2e8f0;
    const fp = new THREE.Group();
    fp.position.set(0, wr, -spec.length * 0.38);
    const fw = createWheelMesh(wr, 0.135, rimTint, wStyle);
    fp.add(fw);
    group.add(fp);
    wheels.push(fw);
    frontSteerPivots.push(fp);

    const rp = new THREE.Group();
    rp.position.set(0, wr, spec.length * 0.38);
    const rw = createWheelMesh(wr, 0.16, rimTint, wStyle);
    rp.add(rw);
    group.add(rp);
    wheels.push(rw);
  }

  // ===========================================================================
  // 5. DTC CAPITAL LOW-FLOOR CITY BUS
  // ===========================================================================
  else if (kind === 'city_bus') {
    const busProfile: Array<[number, number]> = [
      [spec.length * 0.48, wr + 0.06],
      [spec.length * 0.5, wr + 2.18],
      [spec.length * 0.44, wr + 2.42],
      [-spec.length * 0.47, wr + 2.42],
      [-spec.length * 0.5, wr + 0.08],
    ];
    proceduralChassis.add(buildExtrudedProfileMesh(busProfile, spec.width, 0.08, bodyMat));

    // White lower skirt band + dark flush window ribbon with mullions
    const whiteBand = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width + 0.02, 0.36, spec.length * 0.96),
      silverSkidMat,
    );
    whiteBand.position.set(0, wr + 0.62, 0);
    const windowStrip = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width + 0.015, 0.94, spec.length * 0.88),
      glassMat,
    );
    windowStrip.position.set(0, wr + 1.56, 0.06);
    proceduralChassis.add(whiteBand, windowStrip);
    for (let mz = -3.4; mz <= 3.4; mz += 1.35) {
      for (const s of [-1, 1] as const) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.96, 0.08), matteTrimMat);
        mullion.position.set(s * (spec.width * 0.5 + 0.015), wr + 1.56, mz);
        proceduralChassis.add(mullion);
      }
    }

    const frontGlass = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width * 0.88, 1.24, 0.06),
      glassMat,
    );
    frontGlass.position.set(0, wr + 1.48, -spec.length * 0.5 - 0.01);
    const ledBoard = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.22, 0.05), amberMat);
    ledBoard.position.set(0, wr + 2.22, -spec.length * 0.5 - 0.015);
    const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.32, 3.85), silverSkidMat);
    acPod.position.set(0, wr + 2.56, 0.25);
    proceduralChassis.add(frontGlass, ledBoard, acPod);

    for (const s of [-1, 1] as const) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), headlights);
      hl.position.set(s * 0.88, wr + 0.44, -spec.length * 0.5 - 0.02);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.44, 0.07), taillights);
      tl.position.set(s * 0.96, wr + 0.78, spec.length * 0.5 + 0.01);
      addSideMirror(proceduralChassis, s, spec.width * 0.5, wr + 1.72, -spec.length * 0.48, matteTrimMat, matteTrimMat, mirrorGlassMat);
      proceduralChassis.add(hl, tl);
    }
    addLicensePlate(proceduralChassis, 'DL 1P C 7701', 0, wr + 0.24, -spec.length * 0.5 - 0.03, true, 0.72, 0.17);
    addLicensePlate(proceduralChassis, 'DL 1P C 7701', 0, wr + 0.28, spec.length * 0.5 + 0.03, false, 0.72, 0.17);

    addFourWheels(spec.width * 0.46, -2.9, 2.9, 0.38, 'alloy', 0x94a3b8);
  }

  // ===========================================================================
  // 6. UP-16 TATA CANTER DELIVERY TRUCK
  // ===========================================================================
  else if (kind === 'delivery_truck') {
    const cabProfile: Array<[number, number]> = [
      [3.12, wr + 0.08],
      [3.18, wr + 1.05],
      [2.82, wr + 1.82],
      [1.36, wr + 1.82],
      [1.32, wr + 0.08],
    ];
    proceduralChassis.add(buildExtrudedProfileMesh(cabProfile, spec.width * 0.92, 0.06, bodyMat));

    const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(spec.width, 2.15, 4.35), trimMat);
    cargoBox.position.set(0, wr + 1.32, 0.98);
    cargoBox.castShadow = true;
    cargoBox.receiveShadow = true;
    proceduralChassis.add(cargoBox);
    // Side vertical cargo ribs & reflective safety tape
    for (const s of [-1, 1] as const) {
      for (let rz = -0.9; rz <= 2.9; rz += 0.76) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.1, 0.08), silverSkidMat);
        rib.position.set(s * (spec.width * 0.5 + 0.015), wr + 1.32, rz);
        proceduralChassis.add(rib);
      }
      const reflect = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.08, 4.28), amberMat);
      reflect.position.set(s * (spec.width * 0.5 + 0.02), wr + 0.34, 0.98);
      addSideMirror(proceduralChassis, s, spec.width * 0.46, wr + 1.18, -2.9, matteTrimMat, chromeMat, mirrorGlassMat);
      proceduralChassis.add(reflect);
    }

    const ws = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.8, 0.68, 0.05), glassMat);
    ws.position.set(0, wr + 1.3, -3.05);
    ws.rotation.x = -0.35;
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.98, 0.28, 0.24), matteTrimMat);
    bumper.position.set(0, wr + 0.14, -3.2);
    const grille = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.62, 0.38, 0.08), grilleMeshMat);
    grille.position.set(0, wr + 0.58, -3.19);
    proceduralChassis.add(ws, bumper, grille);
    for (const s of [-1, 1] as const) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.08), headlights);
      hl.position.set(s * 0.74, wr + 0.46, -3.22);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.06), taillights);
      tl.position.set(s * 0.78, wr + 0.28, 3.16);
      proceduralChassis.add(hl, tl);
    }

    addLicensePlate(proceduralChassis, 'UP 16 TK 4422', 0, wr + 0.14, -3.33, true, 0.68, 0.16);
    addLicensePlate(proceduralChassis, 'UP 16 TK 4422', 0, wr + 0.32, 3.18, false, 0.68, 0.16);

    addFourWheels(spec.width * 0.45, -2.1, 1.9, 0.36, 'offroad', 0x64748b);
  }

  // ===========================================================================
  // 7. SWARAJ 855 BLUE JAT TRACTOR (Oversized rear lug tires + tall exhaust!)
  // ===========================================================================
  else if (kind === 'tractor') {
    // Cast-iron dark chassis spine
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.52, 2.55), matteTrimMat);
    spine.position.set(0, 0.74, -0.1);
    spine.castShadow = true;
    proceduralChassis.add(spine);

    // Sculpted rounded Swaraj blue engine hood + white accent stripe
    const hood = buildExtrudedProfileMesh(
      [
        [1.48, 0.86],
        [1.46, 1.48],
        [1.26, 1.56],
        [-0.25, 1.54],
        [-0.35, 0.86],
      ],
      0.86,
      0.06,
      bodyMat,
    );
    proceduralChassis.add(hood);
    for (const s of [-1, 1] as const) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.1, 1.52), silverSkidMat);
      stripe.position.set(s * 0.435, 1.24, -0.58);
      proceduralChassis.add(stripe);
    }

    // Rear curved tractor mudguards covering oversized rear tires
    for (const s of [-1, 1] as const) {
      const fender = new THREE.Mesh(
        new THREE.CylinderGeometry(0.84, 0.84, 0.42, 16, 1, true, -Math.PI * 0.48, Math.PI * 0.96),
        bodyMat,
      );
      fender.rotation.z = Math.PI / 2;
      fender.position.set(s * 0.82, 0.72, 0.88);
      proceduralChassis.add(fender);
    }

    // Driver seat, steering column, tall vertical chrome exhaust stack & pre-cleaner
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.42), matteTrimMat);
    seat.position.set(0, 1.38, 0.86);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.56, 8), matteTrimMat);
    col.position.set(0, 1.52, 0.2);
    col.rotation.x = 0.48;
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 6, 14), matteTrimMat);
    wheel.position.set(0, 1.76, 0.32);
    wheel.rotation.x = 0.48;
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 1.15, 10), chromeMat);
    exhaust.position.set(0.32, 1.92, -0.88);
    const airCleaner = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 10), matteTrimMat);
    airCleaner.position.set(-0.24, 1.66, -1.08);
    proceduralChassis.add(seat, col, wheel, exhaust, airCleaner);

    // 4-post canopy roof
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.58), silverSkidMat);
    canopy.position.set(0, 2.34, 0.65);
    canopy.castShadow = true;
    proceduralChassis.add(canopy);
    for (const sx of [-0.66, 0.66]) {
      for (const sz of [-0.02, 1.32]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.24, 6), matteTrimMat);
        post.position.set(sx, 1.72, sz);
        proceduralChassis.add(post);
      }
    }

    for (const hx of [-0.42, 0.42]) {
      const hl = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12).rotateX(Math.PI / 2),
        headlights,
      );
      hl.position.set(hx, 1.08, -1.5);
      proceduralChassis.add(hl);
    }
    for (const tx of [-0.78, 0.78]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.06), taillights);
      tl.position.set(tx, 1.38, 1.34);
      proceduralChassis.add(tl);
    }
    addLicensePlate(proceduralChassis, 'HR 12 TR 0855', 0, 1.0, -1.51, true, 0.56, 0.13);

    // Authentic Tractor wheel sizing: SMALL front steering, HUGE rear agricultural lugs!
    for (const wx of [-0.74, 0.74]) {
      const fp = new THREE.Group();
      fp.position.set(wx, 0.36, -1.16);
      const fw = createWheelMesh(0.36, 0.22, 0xe2e8f0, 'tractor');
      fp.add(fw);
      proceduralWheelGroup.add(fp);
      wheels.push(fw);
      frontSteerPivots.push(fp);
    }
    for (const wx of [-0.82, 0.82]) {
      const rp = new THREE.Group();
      rp.position.set(wx, 0.72, 0.88);
      const rw = createWheelMesh(0.72, 0.38, 0xe2e8f0, 'tractor');
      rp.add(rw);
      proceduralWheelGroup.add(rp);
      wheels.push(rw);
    }
  }

  // ===========================================================================
  // 8. FULL DELHI NCR CARS, SUVS, SPORTS, OMNI & POLICE PCR (Showroom Sculpt!)
  // ===========================================================================
  else {
    const isSports = kind === 'sports';
    const isGwagon = kind === 'suv_gwagon';
    const isFortuner = kind === 'suv_fortuner';
    const isScorpio = kind === 'suv_scorpio';
    const isEndeavour = kind === 'suv_endeavour';
    const isBolero = kind === 'suv_bolero';
    const isOmni = kind === 'omni_van';
    const isPolice = kind === 'police';
    const isHatch = kind === 'hatchback';
    const isSuv = isScorpio || isFortuner || isEndeavour || isBolero || isGwagon || isPolice;
    const halfL = spec.length * 0.5;
    const bodyW = spec.width * 0.94;
    const halfBodyW = bodyW * 0.5;

    // Step A: Lower Body Beltline Profile (cleanly separated from sloped glasshouse!)
    const beltY = isSports ? wr + 0.52 : isOmni ? wr + 0.66 : isSuv ? wr + 0.74 : wr + 0.56;
    const lowerProfile: Array<[number, number]> = isSports
      ? [
          [halfL * 0.96, wr - 0.02],
          [halfL * 1.0, wr + 0.28],
          [halfL * 0.65, wr + 0.44],
          [halfL * 0.35, beltY],
          [-halfL * 0.92, beltY + 0.05],
          [-halfL * 1.0, wr + 0.16],
        ]
      : isOmni
        ? [
            [halfL * 0.94, wr + 0.05],
            [halfL * 0.98, beltY],
            [-halfL * 0.94, beltY],
            [-halfL * 0.98, wr + 0.06],
          ]
        : isGwagon || isBolero
          ? [
              [halfL * 0.95, wr + 0.05],
              [halfL * 1.0, beltY - 0.02],
              [halfL * 0.34, beltY + 0.02],
              [-halfL * 0.95, beltY + 0.02],
              [-halfL * 0.98, wr + 0.07],
            ]
          : isSuv
            ? [
                [halfL * 0.94, wr + 0.05],
                [halfL * 1.0, beltY - 0.06],
                [halfL * 0.36, beltY + 0.02],
                [-halfL * 0.92, beltY + 0.04],
                [-halfL * 0.98, wr + 0.08],
              ]
            : isHatch
              ? [
                  [halfL * 0.92, wr + 0.03],
                  [halfL * 0.98, beltY - 0.06],
                  [halfL * 0.36, beltY + 0.02],
                  [-halfL * 0.9, beltY + 0.02],
                  [-halfL * 0.96, wr + 0.07],
                ]
              : [
                  [halfL * 0.94, wr + 0.03],
                  [halfL * 1.0, beltY - 0.06],
                  [halfL * 0.36, beltY + 0.02],
                  [-halfL * 0.78, beltY + 0.04],
                  [-halfL * 0.98, wr + 0.56],
                  [-halfL * 0.98, wr + 0.07],
                ];

    proceduralChassis.add(buildExtrudedProfileMesh(lowerProfile, bodyW, 0.06, bodyMat));

    // Step B: Sloped Trapezoidal Greenhouse (dark tinted cabin glass + painted floating roof!)
    const roofY = isSports
      ? wr + 0.92
      : isGwagon || isBolero
        ? wr + 1.46
        : isOmni
          ? wr + 1.38
          : isSuv
            ? wr + 1.4
            : wr + 1.12;
    const cabFrontX = isSports
      ? halfL * 0.38
      : isOmni
        ? halfL * 0.94
        : isGwagon || isBolero
          ? halfL * 0.34
          : halfL * 0.36;
    const cabTopFrontX = isSports
      ? halfL * 0.04
      : isOmni
        ? halfL * 0.74
        : isGwagon || isBolero
          ? halfL * 0.22
          : halfL * 0.1;
    const cabTopRearX = isSports
      ? -halfL * 0.44
      : isOmni || isGwagon || isBolero
        ? -halfL * 0.9
        : isSuv
          ? -halfL * 0.82
          : isHatch
            ? -halfL * 0.72
            : -halfL * 0.44;
    const cabRearX = isSports
      ? -halfL * 0.78
      : isOmni || isGwagon || isBolero || isSuv || isHatch
        ? -halfL * 0.94
        : -halfL * 0.76;

    const glassProfile: Array<[number, number]> = [
      [cabFrontX, beltY - 0.02],
      [cabTopFrontX, roofY - 0.05],
      [cabTopRearX, roofY - 0.05],
      [cabRearX, beltY - 0.02],
    ];
    proceduralChassis.add(
      buildExtrudedProfileMesh(glassProfile, bodyW * 0.86, 0.045, glassMat, 2),
    );

    // Floating painted roof cap (black contrast roof on Swift Hatch & Fortuner Legender!)
    const roofCapMat = isHatch || isFortuner ? matteTrimMat : bodyMat;
    const roofCap = buildExtrudedProfileMesh(
      [
        [cabTopFrontX + 0.03, roofY - 0.06],
        [cabTopFrontX - 0.04, roofY + 0.025],
        [cabTopRearX + 0.03, roofY + 0.025],
        [cabTopRearX - 0.03, roofY - 0.06],
      ],
      bodyW * 0.88,
      0.03,
      roofCapMat,
      2,
    );
    proceduralChassis.add(roofCap);

    // Visible cabin pillars (A/B/C pillars + chrome window beltline trim on luxury SUVs & Sedan!)
    const midPillarX = (cabTopFrontX + cabTopRearX) * 0.5;
    for (const s of [-1, 1] as const) {
      const px = s * (halfBodyW * 0.89);
      const bPillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, roofY - beltY - 0.02, 0.095),
        matteTrimMat,
      );
      bPillar.position.set(px, (roofY + beltY) * 0.5, -midPillarX);
      proceduralChassis.add(bPillar);
      if (isFortuner || isScorpio || isEndeavour || isGwagon || kind === 'sedan') {
        const beltTrim = new THREE.Mesh(
          new THREE.BoxGeometry(0.028, 0.028, Math.abs(cabFrontX - cabRearX) * 0.94),
          chromeMat,
        );
        beltTrim.position.set(s * (halfBodyW * 0.93), beltY + 0.01, -(cabFrontX + cabRearX) * 0.5);
        proceduralChassis.add(beltTrim);
      }
    }

    // Subtle interior seats & RHD steering wheel visible inside glasshouse
    addCarInterior(
      proceduralChassis,
      beltY - 0.34,
      -cabFrontX * 0.62,
      -cabRearX * 0.55,
      isOmni ? 0.36 : 0.42,
      darkInteriorMat,
    );

    // Step C: Curved Wheel Arches + Hollowed Dark Wells
    const frontWheelZ = -spec.length * 0.32;
    const rearWheelZ = spec.length * 0.32;
    const archFlareMat = isScorpio || isFortuner || isEndeavour || isBolero ? matteTrimMat : bodyMat;
    for (const s of [-1, 1] as const) {
      addWheelArch(
        proceduralChassis,
        s,
        halfBodyW,
        wr + 0.01,
        frontWheelZ,
        wr,
        archFlareMat,
        seamMat,
        isSuv ? 0.09 : 0.06,
      );
      addWheelArch(
        proceduralChassis,
        s,
        halfBodyW,
        wr + 0.01,
        rearWheelZ,
        wr,
        archFlareMat,
        seamMat,
        isSuv ? 0.09 : 0.06,
      );
    }

    // Side running boards on big NCR SUVs
    if (isFortuner || isScorpio || isEndeavour || isGwagon || isBolero) {
      for (const s of [-1, 1] as const) {
        const board = new THREE.Mesh(
          new THREE.BoxGeometry(0.18, 0.055, spec.length * 0.44),
          isGwagon ? chromeMat : matteTrimMat,
        );
        board.position.set(s * (halfBodyW + 0.09), wr - 0.05, 0);
        proceduralChassis.add(board);
      }
    }

    // Door panel seams, pull handles & side cladding
    addDoorDetails(
      proceduralChassis,
      halfBodyW + 0.025,
      wr + 0.08,
      beltY,
      beltY - 0.14,
      -spec.length * 0.2,
      0.08,
      spec.length * 0.24,
      isSports || isBolero ? matteTrimMat : chromeMat,
      seamMat,
      isSuv && !isGwagon ? matteTrimMat : undefined,
    );

    // Side mirrors
    for (const s of [-1, 1] as const) {
      addSideMirror(
        proceduralChassis,
        s,
        halfBodyW,
        beltY + 0.04,
        -cabFrontX * 0.88,
        isGwagon ? bodyMat : roofCapMat,
        matteTrimMat,
        mirrorGlassMat,
      );
    }

    // Shark-fin antenna on modern cars/SUVs
    if (!isOmni && !isBolero && !isPolice) {
      addSharkFinAntenna(proceduralChassis, roofY + 0.025, -cabTopRearX * 0.72, roofCapMat);
    }

    // Step D: Signature Front Grilles, Intakes, Skid Plates & DRL Headlamps
    const fBumperZ = -halfL - 0.01;
    const frontSplitter = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width * 0.96, 0.14, 0.2),
      isSports ? matteTrimMat : isSuv ? matteTrimMat : bodyMat,
    );
    frontSplitter.position.set(0, wr + 0.08, fBumperZ);
    proceduralChassis.add(frontSplitter);

    if (isSuv) {
      const skid = new THREE.Mesh(
        new THREE.BoxGeometry(spec.width * 0.56, 0.16, 0.1),
        silverSkidMat,
      );
      skid.position.set(0, wr + 0.04, fBumperZ - 0.06);
      skid.rotation.x = 0.35;
      proceduralChassis.add(skid);
    }

    if (isGwagon) {
      // Mercedes G-Wagon Panamericana vertical slat grille + Halo LED round lamps + corner blinkers!
      const grilleBg = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.36, 0.07), grilleMeshMat);
      grilleBg.position.set(0, wr + 0.46, fBumperZ - 0.02);
      proceduralChassis.add(grilleBg);
      for (let i = -4; i <= 4; i++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.32, 0.09), chromeMat);
        slat.position.set(i * 0.105, wr + 0.46, fBumperZ - 0.03);
        proceduralChassis.add(slat);
      }
      for (const hx of [-0.68, 0.68]) {
        addHaloHeadlamp(proceduralChassis, hx, wr + 0.46, fBumperZ - 0.01, 0.145, matteTrimMat, drlWhiteMat, headlights);
        const cornerPod = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.18), amberMat);
        cornerPod.position.set(hx * 1.18, wr + 0.78, -halfL * 0.84);
        proceduralChassis.add(cornerPod);
      }
      // Body-color G-Wagon spare cover w/ chrome ring
      const spareRim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, 0.22, 20).rotateX(Math.PI / 2),
        chromeMat,
      );
      spareRim.position.set(0, wr + 0.72, halfL + 0.1);
      const spareFace = new THREE.Mesh(
        new THREE.CylinderGeometry(0.41, 0.41, 0.24, 20).rotateX(Math.PI / 2),
        bodyMat,
      );
      spareFace.position.set(0, wr + 0.72, halfL + 0.11);
      proceduralChassis.add(spareRim, spareFace);
      // Iconic AMG side-exit twin exhaust tips under running boards!
      for (const s of [-1, 1] as const) {
        for (const ez of [0.32, 0.46]) {
          const tip = new THREE.Mesh(
            new THREE.CylinderGeometry(0.038, 0.038, 0.16, 10).rotateZ(Math.PI / 2),
            chromeMat,
          );
          tip.position.set(s * (halfBodyW + 0.14), wr - 0.05, ez);
          proceduralChassis.add(tip);
        }
      }
    } else if (isFortuner || isScorpio || isEndeavour) {
      // Aggressive hourglass / vertical tooth luxury SUV grille + slim bi-LED DRL eyebrows
      const grilleW = spec.width * 0.56;
      const grilleBg = new THREE.Mesh(
        new THREE.BoxGeometry(grilleW, isFortuner ? 0.4 : 0.36, 0.08),
        grilleMeshMat,
      );
      grilleBg.position.set(0, wr + 0.42, fBumperZ - 0.02);
      proceduralChassis.add(grilleBg);
      if (isScorpio) {
        for (let i = -3; i <= 3; i++) {
          const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.095), chromeMat);
          tooth.position.set(i * 0.13, wr + 0.42, fBumperZ - 0.03);
          proceduralChassis.add(tooth);
        }
      } else {
        for (const gy of [0.54, 0.44, 0.34]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(grilleW * 0.94, 0.042, 0.095), chromeMat);
          bar.position.set(0, wr + gy, fBumperZ - 0.03);
          proceduralChassis.add(bar);
        }
      }
      for (const s of [-1, 1] as const) {
        const hlHouse = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.08), grilleMeshMat);
        hlHouse.position.set(s * (spec.width * 0.35), wr + 0.56, fBumperZ - 0.01);
        const drl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.036, 0.09), drlWhiteMat);
        drl.position.set(s * (spec.width * 0.35), wr + 0.61, fBumperZ - 0.02);
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.068, 0.09), headlights);
        lens.position.set(s * (spec.width * 0.34), wr + 0.54, fBumperZ - 0.02);
        // Sculpted fog pocket
        const fogPocket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.08), matteTrimMat);
        fogPocket.position.set(s * (spec.width * 0.38), wr + 0.24, fBumperZ - 0.01);
        const fogLens = new THREE.Mesh(
          new THREE.CylinderGeometry(0.052, 0.052, 0.09, 10).rotateX(Math.PI / 2),
          drlWhiteMat,
        );
        fogLens.position.set(s * (spec.width * 0.38), wr + 0.24, fBumperZ - 0.02);
        proceduralChassis.add(hlHouse, drl, lens, fogPocket, fogLens);
      }
      // Rear roof spoiler + roof rails
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(bodyW * 0.86, 0.06, 0.28), matteTrimMat);
      spoiler.position.set(0, roofY + 0.02, -cabTopRearX + 0.08);
      proceduralChassis.add(spoiler);
      for (const rx of [-spec.width * 0.36, spec.width * 0.36]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, spec.length * 0.5), chromeMat);
        rail.position.set(rx, roofY + 0.055, 0.35);
        proceduralChassis.add(rail);
      }
    } else {
      // Sports / Sedan / Hatch / Omni / Bolero / Police grille & DRL lamps
      const grille = new THREE.Mesh(
        new THREE.BoxGeometry(spec.width * (isSports ? 0.66 : 0.56), isSports ? 0.22 : 0.24, 0.08),
        isSports || isHatch ? grilleMeshMat : chromeMat,
      );
      grille.position.set(0, wr + (isSports ? 0.18 : 0.34), fBumperZ - 0.01);
      proceduralChassis.add(grille);

      for (const s of [-1, 1] as const) {
        const hl = new THREE.Mesh(
          new THREE.BoxGeometry(0.34, isSports ? 0.09 : 0.13, 0.08),
          headlights,
        );
        hl.position.set(s * (spec.width * 0.35), wr + (isSports ? 0.28 : 0.42), fBumperZ - 0.01);
        const drl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.026, 0.088), drlWhiteMat);
        drl.position.set(s * (spec.width * 0.35), wr + (isSports ? 0.32 : 0.47), fBumperZ - 0.02);
        proceduralChassis.add(hl, drl);
      }
    }

    // Sports GT-R aero package: swan-neck rear GT wing, side skirts, quad exhaust + diffuser
    if (isSports) {
      const diffuser = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.9, 0.16, 0.18), matteTrimMat);
      diffuser.position.set(0, wr + 0.08, halfL + 0.01);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.96, 0.055, 0.32), matteTrimMat);
      wing.position.set(0, wr + 0.86, halfL * 0.88);
      wing.castShadow = true;
      proceduralChassis.add(diffuser, wing);
      for (const s of [-1, 1] as const) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.32, 0.14), matteTrimMat);
        strut.position.set(s * (spec.width * 0.38), wr + 0.68, halfL * 0.88);
        const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, spec.length * 0.56), matteTrimMat);
        skirt.position.set(s * (halfBodyW + 0.03), wr + 0.04, 0);
        proceduralChassis.add(skirt, strut);
      }
      addExhaustTips(proceduralChassis, halfL + 0.04, wr + 0.09, [-0.58, -0.44, 0.44, 0.58], chromeMat, seamMat, 0.042);
    } else if (!isGwagon && !isOmni) {
      addExhaustTips(
        proceduralChassis,
        halfL + 0.04,
        wr + 0.1,
        isFortuner || isEndeavour ? [-0.56, 0.56] : [0.54],
        chromeMat,
        seamMat,
        0.044,
      );
    }

    // Delhi Police PCR authentic blue stripe + flashing multi-pod red/blue LED lightbar + antenna!
    if (isPolice) {
      const blueStripe = new THREE.Mesh(
        new THREE.BoxGeometry(bodyW + 0.04, 0.22, spec.length * 0.92),
        trimMat,
      );
      blueStripe.position.set(0, wr + 0.42, 0);
      const pushBar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.36, 0.12), matteTrimMat);
      pushBar.position.set(0, wr + 0.26, fBumperZ - 0.08);
      const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 1.35, 6), chromeMat);
      whip.position.set(0.68, roofY + 0.35, halfL * 0.65);
      proceduralChassis.add(blueStripe, pushBar, whip);

      policeLightRed = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 0.4,
      });
      policeLightBlue = new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x3b82f6,
        emissiveIntensity: 0.4,
      });
      const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.06, 0.28), matteTrimMat);
      barBase.position.set(0, roofY + 0.055, 0.05);
      const redBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.22), policeLightRed);
      redBeacon.position.set(-0.3, roofY + 0.13, 0.05);
      const blueBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.22), policeLightBlue);
      blueBeacon.position.set(0.3, roofY + 0.13, 0.05);
      proceduralChassis.add(barBase, redBeacon, blueBeacon);
    }

    // Connected crimson LED tailbar (Sports / Fortuner / Scorpio) or sculpted twin taillights
    const tlY = wr + (isSports ? 0.38 : isSuv ? 0.6 : 0.48);
    if (isSports || isFortuner || isEndeavour) {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(spec.width * 0.84, 0.095, 0.06),
        taillights,
      );
      bar.position.set(0, tlY, halfL + 0.015);
      proceduralChassis.add(bar);
    } else if (isScorpio) {
      for (const s of [-1, 1] as const) {
        const tallTl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.07), taillights);
        tallTl.position.set(s * (halfBodyW - 0.12), tlY + 0.18, halfL + 0.01);
        proceduralChassis.add(tallTl);
      }
    } else {
      for (const s of [-1, 1] as const) {
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.06), taillights);
        tl.position.set(s * (spec.width * 0.34), tlY, halfL + 0.015);
        proceduralChassis.add(tl);
      }
    }

    // Authentic NCR HSRP License Plates (front + rear!)
    const plateStr = isPolice
      ? 'DL 1C PC 0100'
      : isSports
        ? 'HR 26 GT 0007'
        : isFortuner
          ? 'HR 26 SY 0001'
          : isEndeavour
            ? 'HR 26 VIP 0009'
            : isBolero
              ? 'HR 12 BD 0012'
              : isGwagon
                ? 'DL 01 G 0063'
                : isOmni
                  ? 'DL 4C OM 9911'
                  : isScorpio
                    ? 'HR 26 SN 0001'
                    : 'DL 3C AB 2025';
    addLicensePlate(proceduralChassis, plateStr, 0, wr + 0.18, fBumperZ - 0.11, true, 0.6, 0.14);
    addLicensePlate(proceduralChassis, plateStr, 0, wr + (isSports ? 0.24 : 0.28), halfL + 0.05, false, 0.6, 0.14);

    // Pick authentic rim style & color per NCR vehicle class
    const wheelStyle: WheelStyle = isGwagon || isFortuner || isEndeavour
      ? 'chrome_multi'
      : isBolero
        ? 'offroad'
        : 'alloy';
    const rimHex = isSports ? 0x1e293b : isGwagon ? 0xd4d4d8 : isBolero ? 0x475569 : 0xe2e8f0;
    const caliperHex = isSports ? 0xf59e0b : isGwagon || isFortuner ? 0xdc2626 : undefined;
    addFourWheels(
      spec.width * 0.46,
      frontWheelZ,
      rearWheelZ,
      isSports ? 0.32 : isSuv ? 0.31 : 0.26,
      wheelStyle,
      rimHex,
      caliperHex,
    );
  }

  let nameSprite: THREE.Sprite | undefined;
  if (nameLabel) {
    nameSprite = createPlayerNameSprite(nameLabel, spec.displayName.split(' ')[0]);
    nameSprite.position.set(0, spec.height + 0.8, 0);
    group.add(nameSprite);
  }

  return {
    group,
    chassisGroup,
    proceduralChassis,
    proceduralWheelGroup,
    customSlot,
    wheels,
    frontSteerPivots,
    bodyMat,
    headlights,
    taillights,
    policeLightRed,
    policeLightBlue,
    nameSprite,
    wheelSpinSign: -1,
  };
}

export function buildNpcRig(shadowTex: THREE.Texture, shirtHex: number): NpcRig {
  const group = new THREE.Group();
  group.add(makeContactShadow(shadowTex, 1.05, 1.05));

  const proceduralBody = new THREE.Group();
  group.add(proceduralBody);

  const realNpcSlot = new THREE.Group();
  group.add(realNpcSlot);

  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.78 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.85 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xb87a4b, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 });

  const makeNpcLeg = (lx: number) => {
    const leg = new THREE.Group();
    leg.position.set(lx, 0.74, 0);
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.56, 4, 8), pantsMat);
    mesh.position.y = -0.35;
    mesh.castShadow = true;
    leg.add(mesh);
    proceduralBody.add(leg);
    return leg;
  };
  const leftLeg = makeNpcLeg(-0.11);
  const rightLeg = makeNpcLeg(0.11);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.56, 10), shirtMat);
  torso.scale.set(1.1, 1, 0.72);
  torso.position.y = 1.02;
  torso.castShadow = true;
  proceduralBody.add(torso);

  const makeNpcArm = (ax: number) => {
    const arm = new THREE.Group();
    arm.position.set(ax, 1.26, 0);
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.38, 4, 8), shirtMat);
    mesh.position.y = -0.22;
    arm.add(mesh);
    proceduralBody.add(arm);
    return arm;
  };
  const leftArm = makeNpcArm(-0.26);
  const rightArm = makeNpcArm(0.26);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), skinMat);
  head.scale.set(0.95, 1.1, 1);
  head.position.y = 1.46;
  head.castShadow = true;
  proceduralBody.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), hairMat);
  hair.scale.set(1, 0.68, 1.02);
  hair.position.set(0, 1.52, 0.005);
  proceduralBody.add(hair);

  return { group, proceduralBody, realNpcSlot, leftLeg, rightLeg, leftArm, rightArm };
}
