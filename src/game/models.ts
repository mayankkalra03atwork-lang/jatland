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
    opacity: 0.85,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.028;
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
    color: 0xd97706, // Saffron-gold royal Haryanvi Safa/Pagdi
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

  // Sculpted Legs (Capsule thighs + calves + tapered desi mojari)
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

    // Traditional curved mojari toe tip
    const toeTip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.09, 8), mojariMat);
    toeTip.rotation.x = -0.4;
    toeTip.position.set(0, -0.78, -0.17);
    legPivot.add(toeTip);

    proceduralGroup.add(legPivot);
    return legPivot;
  };

  const leftLeg = makeLeg(-0.13);
  const rightLeg = makeLeg(0.13);

  // Sculpted Torso: Broad muscular chest + flowing Kurta skirt + fitted Black Nehru Vest
  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.235, 0.195, 0.54, 14),
    kurtaMat,
  );
  chest.scale.set(1.16, 1, 0.72);
  chest.position.y = 1.24;
  chest.castShadow = true;
  proceduralGroup.add(chest);

  const kurtaSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.20, 0.255, 0.34, 14),
    kurtaMat,
  );
  kurtaSkirt.scale.set(1.12, 1, 0.76);
  kurtaSkirt.position.y = 0.88;
  kurtaSkirt.castShadow = true;
  proceduralGroup.add(kurtaSkirt);

  const vest = new THREE.Mesh(
    new THREE.CylinderGeometry(0.245, 0.208, 0.50, 14),
    vestMat,
  );
  vest.scale.set(1.18, 1, 0.75);
  vest.position.y = 1.25;
  vest.castShadow = true;
  proceduralGroup.add(vest);

  // Mandarin collar + Gold Chain + Brass Buttons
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

  // Sculpted Muscular Arms with Rolled Kurta Sleeves + Silver Kada + Watch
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

  // Sculpted Head Group (Rounded skull, jaw, nose, ears, aviator shades, curled handlebar moustache, hair + Pagdi)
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

  // Aviator Sunglasses (twin rounded lenses + gold frame bridge)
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

  // Sculpted Curled Handlebar Moustache via TubeGeometry
  const stacheCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.105, -0.028, -0.118),
    new THREE.Vector3(-0.075, -0.062, -0.14),
    new THREE.Vector3(0, -0.048, -0.148),
    new THREE.Vector3(0.075, -0.062, -0.14),
    new THREE.Vector3(0.105, -0.028, -0.118),
  ]);
  const stacheMesh = new THREE.Mesh(
    new THREE.TubeGeometry(stacheCurve, 16, 0.014, 7, false),
    hairMat,
  );
  head.add(stacheMesh);

  // Light stubble / jawline beard accent
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.125, 12, 10), hairMat);
  beard.scale.set(0.95, 0.72, 0.94);
  beard.position.set(0, -0.065, -0.012);
  head.add(beard);

  // Hair Group (default fade hairstyle)
  const hairGroup = new THREE.Group();
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.148, 14, 10), hairMat);
  hairTop.scale.set(0.98, 0.72, 1.05);
  hairTop.position.set(0, 0.072, 0.008);
  hairGroup.add(hairTop);
  head.add(hairGroup);

  // Royal Haryanvi Pagdi (Safa) Group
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

function createWheelMesh(radius: number, width: number, rimColor = 0xd4d4d8): THREE.Group {
  const wheelGroup = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x161619,
    roughness: 0.86,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: rimColor,
    roughness: 0.18,
    metalness: 0.9,
  });
  const caliperMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.35,
    metalness: 0.5,
  });

  // Main tire drum + rounded shoulder bevel rings
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width * 0.86, 20),
    tireMat,
  );
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  wheelGroup.add(tire);

  const shoulderGeo = new THREE.TorusGeometry(radius * 0.82, radius * 0.18, 8, 20);
  shoulderGeo.rotateY(Math.PI / 2);
  const sL = new THREE.Mesh(shoulderGeo, tireMat);
  sL.position.x = -width * 0.3;
  const sR = new THREE.Mesh(shoulderGeo, tireMat);
  sR.position.x = width * 0.3;
  wheelGroup.add(sL, sR);

  // Inner metallic alloy barrel & brake disc
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.6, radius * 0.6, width * 0.92, 16),
    rimMat,
  );
  hub.rotation.z = Math.PI / 2;
  wheelGroup.add(hub);

  const caliper = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.5, radius * 0.28, radius * 0.22),
    caliperMat,
  );
  caliper.position.set(0, radius * 0.25, -radius * 0.25);
  wheelGroup.add(caliper);

  // 5-spoke star alloy pattern
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.025, radius * 0.98, radius * 0.12),
      rimMat,
    );
    spoke.rotation.x = (i / 5) * Math.PI;
    wheelGroup.add(spoke);
  }

  return wheelGroup;
}

/**
 * Helper to extrude a crisp 2D automotive side silhouette (in Z-Y space) across X with rounded bevels!
 * In our coordinate system, vehicle faces -Z (front is negative Z, rear is positive Z).
 */
function buildExtrudedProfileMesh(
  pointsZY: Array<[number, number]>,
  width: number,
  bevelSize: number,
  material: THREE.Material,
): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(pointsZY[0][0], pointsZY[0][1]);
  for (let i = 1; i < pointsZY.length; i++) {
    shape.lineTo(pointsZY[i][0], pointsZY[i][1]);
  }
  shape.closePath();

  const innerDepth = Math.max(0.1, width - bevelSize * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelThickness: bevelSize,
    bevelSize: bevelSize,
    bevelSegments: 3,
    curveSegments: 8,
  });
  // Rotate so X = -Z..+Z extrusion becomes lateral X width, shape X -> -Z, shape Y -> +Y
  geo.rotateY(Math.PI / 2);
  geo.translate(-innerDepth * 0.5, 0, 0);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildVehicleRig(
  spec: VehicleSpec,
  shadowTex: THREE.Texture,
  colorOverride?: string,
  nameLabel?: string,
): VehicleRig {
  const group = new THREE.Group();
  group.add(makeContactShadow(shadowTex, spec.width * 1.48, spec.length * 1.18));

  const chassisGroup = new THREE.Group();
  group.add(chassisGroup);

  const proceduralChassis = new THREE.Group();
  chassisGroup.add(proceduralChassis);

  const proceduralWheelGroup = new THREE.Group();
  group.add(proceduralWheelGroup);

  const customSlot = new THREE.Group();
  chassisGroup.add(customSlot);

  const primaryHex = colorOverride ?? spec.primaryColor;
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: primaryHex,
    roughness: 0.22,
    metalness: 0.52,
    clearcoat: 0.92,
    clearcoatRoughness: 0.1,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: spec.secondaryColor,
    roughness: 0.58,
    metalness: 0.28,
  });
  const darkInteriorMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.8,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1626,
    roughness: 0.06,
    metalness: 0.25,
    opacity: 0.72,
    transparent: true,
    clearcoat: 1.0,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.92,
  });
  const headlights = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    emissive: 0xfef08a,
    emissiveIntensity: 0.8,
    roughness: 0.15,
  });
  const taillights = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.65,
    roughness: 0.25,
  });

  const wheels: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Group[] = [];

  const addFourWheels = (trackHalfW: number, frontZ: number, rearZ: number, wheelW = 0.28) => {
    const positions: Array<[number, number, boolean]> = [
      [-trackHalfW, frontZ, true],
      [trackHalfW, frontZ, true],
      [-trackHalfW, rearZ, false],
      [trackHalfW, rearZ, false],
    ];
    for (const [wx, wz, isFront] of positions) {
      const steerPivot = new THREE.Group();
      steerPivot.position.set(wx, spec.wheelRadius, wz);
      const wheel = createWheelMesh(spec.wheelRadius, wheelW);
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

  if (kind === 'suv_thar') {
    // Sculpted Kala Sher 4x4 (Mahindra Thar-inspired Off-Roader)
    // Coordinates for buildExtrudedProfileMesh: x = +front(-Z), y = height
    // Note: after rotateY(Math.PI/2), shape x maps to -Z! So positive shape.x = front (-Z)!
    const bodyProfile: Array<[number, number]> = [
      [1.82, wr + 0.02], // front lower chin
      [1.92, wr + 0.22],
      [1.88, wr + 0.68], // hood front edge
      [0.72, wr + 0.72], // windshield cowl
      [0.48, wr + 1.38], // raked A-pillar top
      [-1.78, wr + 1.38], // boxy hardtop roof rear
      [-1.88, wr + 0.68],
      [-1.9, wr + 0.05], // rear bumper
    ];
    const mainBody = buildExtrudedProfileMesh(bodyProfile, 1.66, 0.05, bodyMat);
    proceduralChassis.add(mainBody);

    // Matte black hardtop roof & wide rugged wheel arch flares
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 2.26), trimMat);
    roofCap.position.set(0, wr + 1.38, 0.65);
    proceduralChassis.add(roofCap);

    // Flared side fenders
    for (const sx of [-0.9, 0.9]) {
      const flareF = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 1.05), trimMat);
      flareF.position.set(sx, wr + 0.34, -1.28);
      const flareR = flareF.clone();
      flareR.position.z = 1.28;
      const stepBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 1.45), trimMat);
      stepBar.position.set(sx * 0.96, wr - 0.05, 0);
      proceduralChassis.add(flareF, flareR, stepBar);
    }

    // Windshield & side glass band + interior seats & steering wheel
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.54, 0.08), glassMat);
    windshield.position.set(0, wr + 1.04, -0.62);
    windshield.rotation.x = 0.32;
    proceduralChassis.add(windshield);

    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.48, 1.85), glassMat);
    sideGlass.position.set(0, wr + 1.06, 0.65);
    proceduralChassis.add(sideGlass);

    // Interior seats visible through glass
    for (const sx of [-0.36, 0.36]) {
      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.14), darkInteriorMat);
      seatBack.position.set(sx, wr + 0.85, 0.12);
      proceduralChassis.add(seatBack);
    }
    const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.024, 6, 14), darkInteriorMat);
    steeringWheel.position.set(0.36, wr + 0.86, -0.34);
    steeringWheel.rotation.x = 0.4;
    proceduralChassis.add(steeringWheel);

    // Steel Front Off-Road Bullbar + 7-slot Grille + Winch + Tow Hooks
    const bullBar = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.22, 0.22), trimMat);
    bullBar.position.set(0, wr + 0.12, -1.98);
    proceduralChassis.add(bullBar);

    const barLoop = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 8, 14, Math.PI), chromeMat);
    barLoop.position.set(0, wr + 0.24, -2.02);
    proceduralChassis.add(barLoop);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.44, 0.1), trimMat);
    grille.position.set(0, wr + 0.44, -1.91);
    proceduralChassis.add(grille);

    for (let s = -3; s <= 3; s++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.12), chromeMat);
      slat.position.set(s * 0.14, wr + 0.44, -1.92);
      proceduralChassis.add(slat);
    }

    // Round LED Halo Headlights + Roof LED Lightbar
    const hlGeo = new THREE.CylinderGeometry(0.135, 0.135, 0.08, 14);
    hlGeo.rotateX(Math.PI / 2);
    for (const hx of [-0.68, 0.68]) {
      const hl = new THREE.Mesh(hlGeo, headlights);
      hl.position.set(hx, wr + 0.45, -1.92);
      proceduralChassis.add(hl);
    }
    const roofLedBar = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.09, 0.1), headlights);
    roofLedBar.position.set(0, wr + 1.48, -0.44);
    proceduralChassis.add(roofLedBar);

    // Side mirrors
    for (const mx of [-0.94, 0.94]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.1), trimMat);
      mirror.position.set(mx, wr + 0.88, -0.58);
      proceduralChassis.add(mirror);
    }

    // Rear spare tire + HSRP Indian HR 26 Number Plates + LED Taillights
    const spare = createWheelMesh(0.41, 0.24, 0x334155);
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, wr + 0.68, 2.02);
    proceduralChassis.add(spare);

    const plateTex = createLicensePlateTexture('HR 26 DK 0001');
    const plateMat = new THREE.MeshBasicMaterial({ map: plateTex });
    const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.17), plateMat);
    rearPlate.position.set(-0.46, wr + 0.18, 1.95);
    proceduralChassis.add(rearPlate);

    const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.17), plateMat);
    frontPlate.rotation.y = Math.PI;
    frontPlate.position.set(0, wr + 0.14, -2.09);
    proceduralChassis.add(frontPlate);

    const tlGeo = new THREE.BoxGeometry(0.24, 0.2, 0.08);
    for (const tx of [-0.74, 0.74]) {
      const tl = new THREE.Mesh(tlGeo, taillights);
      tl.position.set(tx, wr + 0.48, 1.93);
      proceduralChassis.add(tl);
    }

    addFourWheels(0.92, -1.28, 1.28, 0.31);
  } else if (kind === 'vip_gypsy') {
    // Iconic Olive Khaki Canvas-Top Classic Jeep (matches Muddy Terrain reference screenshot!)
    const oliveMat = new THREE.MeshStandardMaterial({
      color: colorOverride ?? 0x6f7354,
      roughness: 0.78,
      metalness: 0.14,
    });
    const canvasMat = new THREE.MeshStandardMaterial({
      color: 0xc2b898,
      roughness: 0.94,
      metalness: 0.0,
    });
    const chassisMetal = new THREE.MeshStandardMaterial({
      color: 0x2a2b25,
      roughness: 0.72,
      metalness: 0.45,
    });

    // Lower open Jeep tub & sloped rounded front hood
    const tubProfile: Array<[number, number]> = [
      [1.76, wr + 0.06],
      [1.82, wr + 0.56],
      [0.64, wr + 0.62],
      [0.42, wr + 0.54],
      [-1.72, wr + 0.54],
      [-1.78, wr + 0.06],
    ];
    proceduralChassis.add(buildExtrudedProfileMesh(tubProfile, 1.56, 0.04, oliveMat));

    // Classic flared fenders
    for (const sx of [-0.82, 0.82]) {
      const fFlare = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 1.02), oliveMat);
      fFlare.position.set(sx, wr + 0.34, -1.22);
      const rFlare = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.96), oliveMat);
      rFlare.position.set(sx, wr + 0.34, 1.18);
      const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.25, 8), chassisMetal);
      exhaustPipe.rotation.x = Math.PI / 2;
      exhaustPipe.position.set(sx * 0.95, wr + 0.02, 0.1);
      proceduralChassis.add(fFlare, rFlare, exhaustPipe);
    }

    // Upright flat windshield frame + glass
    const wsFrame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.58, 0.09), oliveMat);
    wsFrame.position.set(0, wr + 0.92, -0.58);
    wsFrame.rotation.x = 0.14;
    const wsGlass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.44, 0.11), glassMat);
    wsGlass.position.set(0, wr + 0.92, -0.58);
    wsGlass.rotation.x = 0.14;
    proceduralChassis.add(wsFrame, wsGlass);

    // Cream-Khaki Fabric Soft-Top Canvas Roof + side valance + roof ribs + roll-bars (open side windows!)
    const canvasRoof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 2.28), canvasMat);
    canvasRoof.position.set(0, wr + 1.26, 0.56);
    canvasRoof.castShadow = true;
    const canvasCrown = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 2.16), canvasMat);
    canvasCrown.position.set(0, wr + 1.35, 0.56);
    for (const rz of [-0.25, 0.55, 1.35]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.04, 0.07), canvasMat);
      rib.position.set(0, wr + 1.39, rz);
      proceduralChassis.add(rib);
    }
    const canvasTrimMat = new THREE.MeshStandardMaterial({ color: 0xa69b7c, roughness: 0.96 });
    for (const sx of [-0.79, 0.79]) {
      const valance = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 2.28), canvasTrimMat);
      valance.position.set(sx, wr + 1.18, 0.56);
      proceduralChassis.add(valance);
    }
    proceduralChassis.add(canvasRoof, canvasCrown);
    const canvasRear = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.72, 0.14), canvasMat);
    canvasRear.position.set(0, wr + 0.9, 1.66);
    proceduralChassis.add(canvasRear);
    for (const sx of [-0.72, 0.72]) {
      const midPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.74, 8), chassisMetal);
      midPillar.position.set(sx, wr + 0.9, 0.45);
      const rearPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.74, 8), chassisMetal);
      rearPillar.position.set(sx, wr + 0.9, 1.62);
      proceduralChassis.add(midPillar, rearPillar);
    }
    // Canvas folded side flaps & rear window cutout
    const rearCut = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 0.16), darkInteriorMat);
    rearCut.position.set(0, wr + 0.92, 1.66);
    proceduralChassis.add(rearCut);

    // Interior bench seats
    for (const sx of [-0.36, 0.36]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.46), darkInteriorMat);
      seat.position.set(sx, wr + 0.55, 0.05);
      proceduralChassis.add(seat);
    }
    // Classic 7-slot olive grille & round headlamps with dark chrome bezels
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.42, 0.08), oliveMat);
    grille.position.set(0, wr + 0.36, -1.81);
    proceduralChassis.add(grille);
    for (let s = -3; s <= 3; s++) {
      const slot = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.26, 0.11), darkInteriorMat);
      slot.position.set(s * 0.135, wr + 0.36, -1.82);
      proceduralChassis.add(slot);
    }
    const bezelGeo = new THREE.CylinderGeometry(0.145, 0.145, 0.06, 14);
    bezelGeo.rotateX(Math.PI / 2);
    const hlGeo = new THREE.CylinderGeometry(0.118, 0.118, 0.09, 14);
    hlGeo.rotateX(Math.PI / 2);
    for (const hx of [-0.62, 0.62]) {
      const bezel = new THREE.Mesh(bezelGeo, chassisMetal);
      bezel.position.set(hx, wr + 0.38, -1.82);
      const hl = new THREE.Mesh(hlGeo, headlights);
      hl.position.set(hx, wr + 0.38, -1.84);
      const blinker = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.06), taillights);
      blinker.position.set(hx, wr + 0.18, -1.84);
      // Side mirrors + wiper blades
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.025, 0.03), chassisMetal);
      arm.position.set(hx * 1.4, wr + 0.84, -0.58);
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.045), chassisMetal);
      mirror.position.set(hx * 1.54, wr + 0.86, -0.58);
      const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.02, 0.03), chassisMetal);
      wiper.position.set(hx * 0.52, wr + 0.78, -0.64);
      wiper.rotation.z = 0.28;
      proceduralChassis.add(bezel, hl, blinker, arm, mirror, wiper);
    }
    // Front tubular steel bull-bar + tow hooks
    const fBump = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 0.18), chassisMetal);
    fBump.position.set(0, wr + 0.08, -1.88);
    const bullBarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 8), chassisMetal);
    bullBarTop.rotation.z = Math.PI / 2;
    bullBarTop.position.set(0, wr + 0.44, -1.96);
    for (const bx of [-0.46, 0.46]) {
      const bullLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.36, 8), chassisMetal);
      bullLeg.position.set(bx, wr + 0.26, -1.95);
      proceduralChassis.add(bullLeg);
    }
    const rBump = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 0.18), oliveMat);
    rBump.position.set(0, wr + 0.08, 1.82);
    proceduralChassis.add(fBump, bullBarTop, rBump);

    // Exposed rear spare tire (signature look!)
    const spare = createWheelMesh(0.39, 0.22, 0x5c6047);
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, wr + 0.56, 1.88);
    proceduralChassis.add(spare);

    const tlGeo = new THREE.BoxGeometry(0.22, 0.16, 0.07);
    for (const tx of [-0.62, 0.62]) {
      const tl = new THREE.Mesh(tlGeo, taillights);
      tl.position.set(tx, wr + 0.36, 1.79);
      proceduralChassis.add(tl);
    }
    const plateTex = createLicensePlateTexture('DL 3C GY 0047');
    const plateMat = new THREE.MeshBasicMaterial({ map: plateTex });
    const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), plateMat);
    rearPlate.position.set(-0.46, wr + 0.16, 1.89);
    proceduralChassis.add(rearPlate);

    addFourWheels(0.84, -1.22, 1.18, 0.28);
  } else if (kind === 'auto_rickshaw' || kind === 'e_rickshaw') {
    const isElectric = kind === 'e_rickshaw';
    // Sculpted Green & Yellow Delhi CNG Auto-Rickshaw OR Blue & White Delhi E-Rickshaw
    const lowerMat = new THREE.MeshPhysicalMaterial({
      color: isElectric ? 0x0284c7 : 0x15803d,
      roughness: 0.32,
      metalness: 0.25,
      clearcoat: 0.65,
    });
    const bandMat = new THREE.MeshPhysicalMaterial({
      color: isElectric ? 0xf8fafc : 0xfacc15,
      roughness: 0.3,
      metalness: 0.2,
      clearcoat: 0.65,
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      color: isElectric ? 0x0369a1 : 0x1c1917,
      roughness: 0.86,
    });

    const autoBody: Array<[number, number]> = [
      [1.18, wr + 0.06],
      [1.22, wr + 0.56],
      [0.65, wr + 0.64],
      [0.65, wr + 0.38],
      [-1.12, wr + 0.38],
      [-1.18, wr + 0.06],
    ];
    proceduralChassis.add(buildExtrudedProfileMesh(autoBody, 1.24, 0.04, lowerMat));

    const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.27, 0.28, 1.75), bandMat);
    skirt.position.set(0, wr + 0.52, 0.25);
    proceduralChassis.add(skirt);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.5, 0.06), glassMat);
    windshield.position.set(0, wr + 0.92, -0.82);
    windshield.rotation.x = 0.25;
    proceduralChassis.add(windshield);

    const canopyProfile: Array<[number, number]> = [
      [0.85, wr + 1.15],
      [0.68, wr + 1.38],
      [-1.08, wr + 1.38],
      [-1.16, wr + 0.72],
      [-0.95, wr + 0.72],
      [-0.92, wr + 1.18],
    ];
    proceduralChassis.add(buildExtrudedProfileMesh(canopyProfile, 1.28, 0.03, canopyMat));

    const headLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), headlights);
    headLamp.rotation.x = Math.PI / 2;
    headLamp.position.set(0, wr + 0.48, -1.24);
    proceduralChassis.add(headLamp);

    const rimTint = isElectric ? 0xe2e8f0 : 0xfacc15;
    const frontPivot = new THREE.Group();
    frontPivot.position.set(0, wr, -0.95);
    const fWheel = createWheelMesh(wr, 0.18, rimTint);
    frontPivot.add(fWheel);
    group.add(frontPivot);
    wheels.push(fWheel);
    frontSteerPivots.push(frontPivot);

    for (const rx of [-0.62, 0.62]) {
      const rp = new THREE.Group();
      rp.position.set(rx, wr, 0.85);
      const rw = createWheelMesh(wr, 0.18, rimTint);
      rp.add(rw);
      group.add(rp);
      wheels.push(rw);
    }
  } else if (kind === 'motorcycle' || kind === 'scooter' || kind === 'splendor' || kind === 'ktm_duke') {
    const isScooter = kind === 'scooter';
    const isDuke = kind === 'ktm_duke';
    const isSplendor = kind === 'splendor';
    const frame = new THREE.Mesh(
      new THREE.CapsuleGeometry(isScooter ? 0.18 : 0.145, spec.length * 0.56, 6, 10),
      bodyMat,
    );
    frame.rotation.x = Math.PI / 2;
    frame.position.set(0, wr + 0.34, 0.05);
    frame.castShadow = true;
    proceduralChassis.add(frame);

    const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.56, 6, 10), darkInteriorMat);
    seat.rotation.x = Math.PI / 2;
    seat.position.set(0, wr + 0.56, 0.25);
    proceduralChassis.add(seat);

    if (!isScooter) {
      const tank = new THREE.Mesh(new THREE.SphereGeometry(isDuke ? 0.24 : 0.21, 12, 10), bodyMat);
      tank.scale.set(isDuke ? 0.95 : 0.82, isDuke ? 0.78 : 0.68, 1.35);
      tank.position.set(0, wr + 0.62, -0.22);
      proceduralChassis.add(tank);

      const exhaust = new THREE.Mesh(
        new THREE.CylinderGeometry(0.042, 0.055, isDuke ? 0.8 : 1.15, 10),
        isDuke ? trimMat : chromeMat,
      );
      exhaust.rotation.x = isDuke ? Math.PI / 2 - 0.2 : Math.PI / 2;
      exhaust.position.set(0.2, wr + (isDuke ? 0.28 : 0.18), 0.38);
      proceduralChassis.add(exhaust);

      if (isSplendor) {
        const rack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.36), chromeMat);
        rack.position.set(0, wr + 0.64, 0.78);
        proceduralChassis.add(rack);
      }
      if (isDuke) {
        const trellisL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.68), bodyMat);
        trellisL.position.set(-0.14, wr + 0.42, -0.1);
        const trellisR = trellisL.clone();
        trellisR.position.x = 0.14;
        proceduralChassis.add(trellisL, trellisR);
      }
    } else {
      const apron = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.42, 6, 10), bodyMat);
      apron.position.set(0, wr + 0.48, -0.58);
      proceduralChassis.add(apron);
    }

    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.76, 8), chromeMat);
    fork.position.set(0, wr + 0.44, -spec.length * 0.34);
    fork.rotation.x = 0.28;
    proceduralChassis.add(fork);

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 8), chromeMat);
    handle.rotation.z = Math.PI / 2;
    handle.position.set(0, wr + 0.8, -spec.length * 0.28);
    proceduralChassis.add(handle);

    const hl = new THREE.Mesh(
      isDuke ? new THREE.BoxGeometry(0.18, 0.16, 0.12) : new THREE.SphereGeometry(0.1, 12, 10),
      headlights,
    );
    hl.position.set(0, wr + 0.66, -spec.length * 0.42);
    proceduralChassis.add(hl);

    // Classic Indian motorcycle details: mudguards, engine block, twin rear shocks & red taillight
    const frontFender = new THREE.Mesh(
      new THREE.CylinderGeometry(wr + 0.06, wr + 0.06, 0.16, 12, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
      bodyMat,
    );
    frontFender.rotation.z = Math.PI / 2;
    frontFender.position.set(0, wr + 0.02, -spec.length * 0.38);
    const rearFender = new THREE.Mesh(
      new THREE.CylinderGeometry(wr + 0.065, wr + 0.065, 0.18, 12, 1, true, -Math.PI * 0.2, Math.PI * 0.72),
      bodyMat,
    );
    rearFender.rotation.z = Math.PI / 2;
    rearFender.position.set(0, wr + 0.04, spec.length * 0.34);
    const crankcaseMat = new THREE.MeshStandardMaterial({
      color: 0x26292f,
      roughness: 0.38,
      metalness: 0.72,
    });
    const engineBlock = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.26, 10),
      crankcaseMat,
    );
    engineBlock.rotation.z = Math.PI / 2;
    engineBlock.position.set(0, wr + 0.17, -0.04);
    const cylHead = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.095, 0.24, 8),
      chromeMat,
    );
    cylHead.position.set(0, wr + 0.34, -0.08);
    cylHead.rotation.x = 0.18;
    const tailLamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.08, 0.06),
      taillights,
    );
    tailLamp.position.set(0, wr + 0.56, spec.length * 0.45);
    const shockL = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.44, 6), chromeMat);
    shockL.position.set(-0.14, wr + 0.28, spec.length * 0.26);
    shockL.rotation.x = -0.35;
    const shockR = shockL.clone();
    shockR.position.x = 0.14;
    proceduralChassis.add(frontFender, rearFender, engineBlock, cylHead, tailLamp, shockL, shockR);

    const fp = new THREE.Group();
    fp.position.set(0, wr, -spec.length * 0.38);
    const fw = createWheelMesh(wr, 0.14, isDuke ? 0xea580c : 0xd4d4d8);
    fp.add(fw);
    group.add(fp);
    wheels.push(fw);
    frontSteerPivots.push(fp);

    const rp = new THREE.Group();
    rp.position.set(0, wr, spec.length * 0.38);
    const rw = createWheelMesh(wr, 0.16, isDuke ? 0xea580c : 0xd4d4d8);
    rp.add(rw);
    group.add(rp);
    wheels.push(rw);
  } else if (kind === 'city_bus') {
    const busProfile: Array<[number, number]> = [
      [spec.length * 0.48, wr + 0.06],
      [spec.length * 0.5, wr + 2.18],
      [spec.length * 0.44, wr + 2.38],
      [-spec.length * 0.47, wr + 2.38],
      [-spec.length * 0.5, wr + 0.08],
    ];
    proceduralChassis.add(buildExtrudedProfileMesh(busProfile, spec.width, 0.06, bodyMat));

    const windowStrip = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width + 0.03, 0.88, spec.length * 0.88),
      glassMat,
    );
    windowStrip.position.set(0, wr + 1.56, 0.08);
    proceduralChassis.add(windowStrip);

    const frontGlass = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width * 0.88, 1.15, 0.1),
      glassMat,
    );
    frontGlass.position.set(0, wr + 1.5, -spec.length * 0.5 - 0.02);
    proceduralChassis.add(frontGlass);

    const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.28, 3.8), trimMat);
    acPod.position.set(0, wr + 2.52, 0.25);
    proceduralChassis.add(acPod);

    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.1), headlights);
    hlL.position.set(-0.9, wr + 0.45, -spec.length * 0.5 - 0.03);
    proceduralChassis.add(hlL);
    const hlR = hlL.clone();
    hlR.position.x = 0.9;
    proceduralChassis.add(hlR);

    addFourWheels(spec.width * 0.46, -2.9, 2.9, 0.38);
  } else if (kind === 'delivery_truck') {
    // UP-16 Tata Canter Cargo Truck (procedural fallback before truck.glb mounts)
    const cab = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.92, 1.72, 1.85), bodyMat);
    cab.position.set(0, wr + 0.95, -2.25);
    cab.castShadow = true;
    proceduralChassis.add(cab);

    const cargoBox = new THREE.Mesh(new THREE.BoxGeometry(spec.width, 2.05, 4.35), trimMat);
    cargoBox.position.set(0, wr + 1.25, 1.0);
    cargoBox.castShadow = true;
    proceduralChassis.add(cargoBox);

    const ws = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.8, 0.68, 0.08), glassMat);
    ws.position.set(0, wr + 1.22, -3.19);
    proceduralChassis.add(ws);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.98, 0.28, 0.24), darkInteriorMat);
    bumper.position.set(0, wr + 0.12, -3.22);
    proceduralChassis.add(bumper);

    const plateTex = createLicensePlateTexture('UP 16 TK 4422');
    const plateMat = new THREE.MeshBasicMaterial({ map: plateTex });
    const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.16), plateMat);
    rearPlate.position.set(0, wr + 0.35, 3.2);
    proceduralChassis.add(rearPlate);

    addFourWheels(spec.width * 0.45, -2.1, 1.9, 0.36);
  } else {
    // Sculpted ExtrudeGeometry Silhouettes for Fortuner, Endeavour, Bolero, G-Wagon, Omni Van, Sports Car, Scorpio, Sedan, Hatchback, Police PCR
    const isSports = kind === 'sports';
    const isGwagon = kind === 'suv_gwagon';
    const isOmni = kind === 'omni_van';
    const isBolero = kind === 'suv_bolero';
    const isSuv =
      kind === 'suv_scorpio' ||
      kind === 'suv_fortuner' ||
      kind === 'suv_endeavour' ||
      isBolero ||
      isGwagon ||
      kind === 'police';
    const isHatch = kind === 'hatchback';
    const halfL = spec.length * 0.5;

    let profile: Array<[number, number]>;
    if (isSports) {
      profile = [
        [halfL * 0.96, wr - 0.02],
        [halfL * 1.0, wr + 0.26],
        [halfL * 0.35, wr + 0.48],
        [halfL * 0.04, wr + 0.86],
        [-halfL * 0.44, wr + 0.86],
        [-halfL * 0.92, wr + 0.52],
        [-halfL * 1.0, wr + 0.14],
      ];
    } else if (isOmni) {
      profile = [
        [halfL * 0.94, wr + 0.04],
        [halfL * 0.98, wr + 0.72],
        [halfL * 0.78, wr + 1.38],
        [-halfL * 0.92, wr + 1.38],
        [-halfL * 0.98, wr + 0.52],
        [-halfL * 0.98, wr + 0.06],
      ];
    } else if (isGwagon || isBolero) {
      profile = [
        [halfL * 0.96, wr + 0.04],
        [halfL * 1.0, wr + 0.72],
        [halfL * 0.34, wr + 0.76],
        [halfL * 0.22, wr + 1.44],
        [-halfL * 0.94, wr + 1.44],
        [-halfL * 0.98, wr + 0.62],
        [-halfL * 0.98, wr + 0.06],
      ];
    } else if (isSuv) {
      profile = [
        [halfL * 0.94, wr + 0.04],
        [halfL * 1.0, wr + 0.68],
        [halfL * 0.36, wr + 0.76],
        [halfL * 0.12, wr + 1.38],
        [-halfL * 0.86, wr + 1.36],
        [-halfL * 0.98, wr + 0.62],
        [-halfL * 0.98, wr + 0.08],
      ];
    } else if (isHatch) {
      profile = [
        [halfL * 0.92, wr + 0.02],
        [halfL * 0.98, wr + 0.48],
        [halfL * 0.36, wr + 0.6],
        [halfL * 0.1, wr + 1.12],
        [-halfL * 0.72, wr + 1.1],
        [-halfL * 0.98, wr + 0.52],
        [-halfL * 0.96, wr + 0.06],
      ];
    } else {
      profile = [
        [halfL * 0.94, wr + 0.02],
        [halfL * 1.0, wr + 0.48],
        [halfL * 0.36, wr + 0.58],
        [halfL * 0.12, wr + 1.1],
        [-halfL * 0.45, wr + 1.1],
        [-halfL * 0.78, wr + 0.68],
        [-halfL * 0.98, wr + 0.58],
        [-halfL * 0.98, wr + 0.06],
      ];
    }

    const sculptedBody = buildExtrudedProfileMesh(
      profile,
      spec.width * 0.96,
      0.06,
      bodyMat,
    );
    proceduralChassis.add(sculptedBody);

    // Flush dark glass greenhouse
    const cabH = isSports ? 0.34 : isSuv || isOmni ? 0.52 : 0.42;
    const cabY = isSports ? wr + 0.64 : isSuv || isOmni ? wr + 1.06 : wr + 0.84;
    const cabL = isHatch || isOmni ? spec.length * 0.64 : spec.length * 0.48;
    const glassBand = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width * 0.94, cabH, cabL),
      glassMat,
    );
    glassBand.position.set(0, cabY, isSports ? 0.25 : 0.12);
    proceduralChassis.add(glassBand);

    // Chrome front radiator grille + side mirrors + bumpers
    const grille = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width * (isSuv ? 0.64 : 0.54), isSuv ? 0.32 : 0.22, 0.09),
      isSports ? trimMat : chromeMat,
    );
    grille.position.set(0, wr + (isSports ? 0.2 : isSuv ? 0.44 : 0.38), -halfL - 0.01);
    proceduralChassis.add(grille);

    const frontSplitter = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width * 0.98, 0.16, 0.22),
      trimMat,
    );
    frontSplitter.position.set(0, wr + 0.08, -halfL - 0.02);
    proceduralChassis.add(frontSplitter);

    // Roof rails & rear spare wheel cover for luxury NCR SUVs
    if (kind === 'suv_fortuner' || kind === 'suv_endeavour' || isGwagon) {
      for (const rx of [-spec.width * 0.38, spec.width * 0.38]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, spec.length * 0.54), chromeMat);
        rail.position.set(rx, wr + (isGwagon ? 1.5 : 1.44), 0.38);
        proceduralChassis.add(rail);
      }
    }
    if (isGwagon) {
      const spareCover = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 18), bodyMat);
      spareCover.rotation.x = Math.PI / 2;
      spareCover.position.set(0, wr + 0.72, halfL + 0.08);
      proceduralChassis.add(spareCover);
    }

    for (const mx of [-spec.width * 0.52, spec.width * 0.52]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.1), bodyMat);
      mirror.position.set(mx, wr + 0.68, -spec.length * 0.14);
      proceduralChassis.add(mirror);
    }

    if (isSports) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(spec.width * 0.94, 0.07, 0.3), trimMat);
      wing.position.set(0, wr + 0.72, halfL * 0.86);
      proceduralChassis.add(wing);
      for (const sx of [-spec.width * 0.4, spec.width * 0.4]) {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.14), trimMat);
        strut.position.set(sx, wr + 0.58, halfL * 0.86);
        proceduralChassis.add(strut);
      }
    }

    if (kind === 'police') {
      const blueStripe = new THREE.Mesh(
        new THREE.BoxGeometry(spec.width + 0.03, 0.22, spec.length * 0.92),
        trimMat,
      );
      blueStripe.position.set(0, wr + 0.42, 0);
      proceduralChassis.add(blueStripe);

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
      const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.07, 0.26), darkInteriorMat);
      barBase.position.set(0, wr + 1.42, 0.05);
      proceduralChassis.add(barBase);
      const redBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.22), policeLightRed);
      redBeacon.position.set(-0.28, wr + 1.49, 0.05);
      const blueBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.22), policeLightBlue);
      blueBeacon.position.set(0.28, wr + 1.49, 0.05);
      proceduralChassis.add(redBeacon, blueBeacon);
    }

    const hlY = wr + (isSports ? 0.26 : isSuv ? 0.48 : 0.36);
    for (const hx of [-spec.width * 0.35, spec.width * 0.35]) {
      const hl = new THREE.Mesh(
        isGwagon
          ? new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12).rotateX(Math.PI / 2)
          : new THREE.BoxGeometry(0.32, 0.12, 0.08),
        headlights,
      );
      hl.position.set(hx, hlY, -halfL - 0.01);
      proceduralChassis.add(hl);
    }

    const tlBar = new THREE.Mesh(
      new THREE.BoxGeometry(isSports ? spec.width * 0.86 : spec.width * 0.32, 0.11, 0.07),
      taillights,
    );
    if (isSports) {
      tlBar.position.set(0, hlY + 0.1, halfL + 0.01);
      proceduralChassis.add(tlBar);
    } else {
      for (const tx of [-spec.width * 0.34, spec.width * 0.34]) {
        const tl = tlBar.clone();
        tl.position.set(tx, hlY + 0.06, halfL + 0.01);
        proceduralChassis.add(tl);
      }
    }

    // Authentic NCR Number Plates
    const plateStr =
      kind === 'police'
        ? 'DL 1C PC 0100'
        : kind === 'sports'
          ? 'HR 26 GT 0007'
          : kind === 'suv_fortuner'
            ? 'HR 26 SY 0001'
            : kind === 'suv_endeavour'
              ? 'HR 26 VIP 0009'
              : kind === 'suv_bolero'
                ? 'HR 12 BD 0012'
                : kind === 'suv_gwagon'
                  ? 'DL 01 G 0063'
                  : kind === 'omni_van'
                    ? 'DL 4C OM 9911'
                    : 'DL 3C AB 2025';
    const plateTex = createLicensePlateTexture(plateStr);
    const plateMat = new THREE.MeshBasicMaterial({ map: plateTex });
    const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.15), plateMat);
    rearPlate.position.set(0, wr + 0.22, halfL + 0.03);
    proceduralChassis.add(rearPlate);

    addFourWheels(spec.width * 0.46, -spec.length * 0.32, spec.length * 0.32, isSuv ? 0.31 : 0.27);
  }

  if (kind === 'tractor') {
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 1.8), bodyMat);
    hood.position.set(0, 1.05, -0.55);
    hood.castShadow = true;
    proceduralChassis.add(hood);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.08, 1.5), trimMat);
    canopy.position.set(0, 2.18, 0.65);
    proceduralChassis.add(canopy);

    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.9, 8), chromeMat);
    exhaust.position.set(0.32, 1.72, -0.95);
    proceduralChassis.add(exhaust);

    for (const hx of [-0.42, 0.42]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), headlights);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(hx, 1.02, -1.46);
      proceduralChassis.add(hl);
    }
    for (const tx of [-0.72, 0.72]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.08), taillights);
      tl.position.set(tx, 1.05, 1.35);
      proceduralChassis.add(tl);
    }
    addFourWheels(0.78, -1.15, 0.88, 0.34);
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
