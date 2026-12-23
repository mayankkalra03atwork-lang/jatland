import * as THREE from 'three';
import { createSignboardTexture, WorldTextures } from './textures';

export type InteriorId = 'haweli_interior' | 'summer_house_cafe' | 'delhi_24x7_mart';

export type InteriorStationKind =
  | 'exit'
  | 'rest'
  | 'hookah'
  | 'safe'
  | 'wardrobe'
  | 'food'
  | 'jukebox'
  | 'atm';

export interface InteriorStation {
  id: string;
  kind: InteriorStationKind;
  labelEn: string;
  labelHi: string;
  labelHr: string;
  // World coordinates inside the isolated interior room
  x: number;
  z: number;
  radius: number;
  cost?: number;
  reward?: number;
  healthRestore?: number;
  staminaRestore?: number;
  toastEn: string;
  toastHi: string;
  toastHr: string;
}

export interface InteriorDef {
  id: InteriorId;
  nameEn: string;
  nameHi: string;
  nameHr: string;
  subtitleEn: string;
  // Outdoor doorway position (player walks here & presses E to enter)
  entryX: number;
  entryZ: number;
  entryRadius: number;
  doorFacing: 'px' | 'nx' | 'pz' | 'nz';
  doorSign: string;
  doorAccent: string;
  // Where player stands when exiting back outside
  exitReturnX: number;
  exitReturnZ: number;
  exitReturnHeading: number;
  // Isolated room center in world space (far from outdoor NCR map)
  originX: number;
  originZ: number;
  width: number;
  depth: number;
  height: number;
  // Player spawn inside room
  spawnX: number;
  spawnZ: number;
  spawnHeading: number;
  stations: InteriorStation[];
}

export const INTERIOR_DEFS: InteriorDef[] = [
  {
    id: 'haweli_interior',
    nameEn: 'Choudhary Jat Ki Haweli (Inside)',
    nameHi: 'चौधरी जाट की हवेली (अंदर)',
    nameHr: 'अपणी हवेली के अंदर',
    subtitleEn: 'Safe house, Tijori vault, Hookah lounge & Wardrobe',
    entryX: -103.5,
    entryZ: 81.2,
    entryRadius: 3.4,
    doorFacing: 'px',
    doorSign: 'HAWELI BAITHAK · [E] ENTER',
    doorAccent: '#f59e0b',
    exitReturnX: -101.8,
    exitReturnZ: 81.2,
    exitReturnHeading: Math.PI * 0.5,
    originX: 2000,
    originZ: 0,
    width: 14,
    depth: 12,
    height: 4.6,
    spawnX: 2005.2,
    spawnZ: 0,
    spawnHeading: Math.PI * 0.5,
    stations: [
      {
        id: 'haweli_exit',
        kind: 'exit',
        labelEn: 'Exit to Haweli Courtyard',
        labelHi: 'हवेली आँगन में बाहर जाएँ',
        labelHr: 'बाहर आँगन में चाल',
        x: 2006.1,
        z: 0,
        radius: 2.3,
        toastEn: 'Stepped back into Choudhary Haweli courtyard.',
        toastHi: 'हवेली के आँगन में बाहर आए।',
        toastHr: 'हवेली के आँगन में आ गया भाई!',
      },
      {
        id: 'haweli_bed',
        kind: 'rest',
        labelEn: 'Rest, Heal & Save Game (Diwan)',
        labelHi: 'आराम करें और गेम सेव करें (दीवान)',
        labelHr: 'आराम कर अर गेम सेव कर (खाट)',
        x: 1995.2,
        z: -3.8,
        radius: 2.6,
        healthRestore: 100,
        staminaRestore: 100,
        toastEn: 'Rested on the Haweli Diwan! Health 100%, Progress Saved.',
        toastHi: 'हवेली के दीवान पर आराम किया! सेहत 100%, गेम सेव।',
        toastHr: 'दीवान पै सो के ताक़त 100% कर ली, गेम सेव होग्या!',
      },
      {
        id: 'haweli_hookah',
        kind: 'hookah',
        labelEn: 'Pull Shahi Brass Hookah',
        labelHi: 'शाही पीतल हुक्का पीएँ',
        labelHr: 'ताऊ का पीतल हुक्का गुड़गुड़ा',
        x: 2000.0,
        z: -4.2,
        radius: 2.3,
        healthRestore: 100,
        staminaRestore: 100,
        toastEn: 'Shahi Haweli hookah pull! Stress gone, 100% stamina!',
        toastHi: 'देसी हुक्के का शाही दम! ताक़त वापस!',
        toastHr: 'एक नंबर हुक्का सै भाई, जोश फुल होग्या!',
      },
      {
        id: 'haweli_safe',
        kind: 'safe',
        labelEn: 'Steel Tijori Safe (Collect ₹500 Rent)',
        labelHi: 'स्टील तिजोरी (₹500 किराया लें)',
        labelHr: 'तिजोरी खोल (₹500 खेत किराया)',
        x: 1994.4,
        z: 3.6,
        radius: 2.3,
        reward: 500,
        toastEn: 'Collected ₹500 farm & shop rent from the Tijori vault!',
        toastHi: 'तिजोरी से ₹500 खेत का किराया निकाला!',
        toastHr: 'तिजोरी तै ₹500 रोकड़ा काढ़ लिया भाई!',
      },
      {
        id: 'haweli_wardrobe',
        kind: 'wardrobe',
        labelEn: 'Teak Wardrobe (Open Jat Garage)',
        labelHi: 'अलमारी खोलें (गैराज / कपड़े)',
        labelHr: 'कपड़े बदल / गैराज खोल',
        x: 2002.6,
        z: 4.7,
        radius: 2.3,
        toastEn: 'Opened Jat Garage & Wardrobe customization.',
        toastHi: 'जाट गैराज और कपड़े मेन्यू खुला।',
        toastHr: 'जाट गैराज खुल गया भाई!',
      },
      {
        id: 'haweli_dining',
        kind: 'food',
        labelEn: 'Eat Desi Ghee Roti & Lassi',
        labelHi: 'देसी घी रोटी और मलाई लस्सी खाएँ',
        labelHr: 'देशी घी की रोटी अर लस्सी खा',
        x: 1999.6,
        z: 2.2,
        radius: 2.4,
        healthRestore: 100,
        staminaRestore: 100,
        toastEn: 'Fresh Bajra Roti, Makkhan & chilled Lassi! Full HP!',
        toastHi: 'गरम बाजरे की रोटी, मक्खन और ठंडी लस्सी!',
        toastHr: 'चूरमा अर लस्सी खा ली भाई, स्वाद आ गया!',
      },
    ],
  },
  {
    id: 'summer_house_cafe',
    nameEn: 'Summer House Cafe & Lounge',
    nameHi: 'समर हाउस कैफ़े व लाउंज (HKV)',
    nameHr: 'समर हाउस कैफ़े (हौज़ ख़ास)',
    subtitleEn: 'Espresso bar, Shisha booth & DJ console',
    entryX: 12.6,
    entryZ: -8.0,
    entryRadius: 3.4,
    doorFacing: 'nx',
    doorSign: 'SUMMER HOUSE · [E] ENTER',
    doorAccent: '#f97316',
    exitReturnX: 11.2,
    exitReturnZ: -8.0,
    exitReturnHeading: -Math.PI * 0.5,
    originX: 2000,
    originZ: 60,
    width: 14,
    depth: 12,
    height: 4.4,
    spawnX: 1994.8,
    spawnZ: 60,
    spawnHeading: -Math.PI * 0.5,
    stations: [
      {
        id: 'cafe_exit',
        kind: 'exit',
        labelEn: 'Exit to Hauz Khas Village',
        labelHi: 'हौज़ ख़ास विलेज बाहर जाएँ',
        labelHr: 'बाहर हौज़ ख़ास गली में चाल',
        x: 1993.9,
        z: 60,
        radius: 2.3,
        toastEn: 'Stepped out onto Hauz Khas Village main street.',
        toastHi: 'हौज़ ख़ास विलेज गली में बाहर आए।',
        toastHr: 'हौज़ ख़ास की सड़क पै आ गया भाई!',
      },
      {
        id: 'cafe_espresso',
        kind: 'food',
        labelEn: 'Order Masala Chai / Cold Coffee (₹60)',
        labelHi: 'मसाला चाय / कोल्ड कॉफ़ी लें (₹60)',
        labelHr: 'कड़क चाय / कोल्ड कॉफ़ी पी (₹60)',
        x: 2003.4,
        z: 56.2,
        radius: 2.6,
        cost: 60,
        healthRestore: 100,
        staminaRestore: 100,
        toastEn: 'Fresh HKV Cold Coffee & Peri-Peri Fries! (-₹60) Full HP!',
        toastHi: 'हौज़ ख़ास की कोल्ड कॉफ़ी और स्नैक्स! (-₹60) पूरी एनर्जी!',
        toastHr: 'एक नंबर कॉफ़ी पी ली भाई! (-₹60) जोश फुल!',
      },
      {
        id: 'cafe_hookah',
        kind: 'hookah',
        labelEn: 'Shisha Lounge Booth (₹120)',
        labelHi: 'शीशा / हुक्का बूथ (₹120)',
        labelHr: 'मिंट हुक्का बूथ (₹120)',
        x: 2003.6,
        z: 63.8,
        radius: 2.5,
        cost: 120,
        healthRestore: 100,
        staminaRestore: 100,
        toastEn: 'Double-Apple Mint Hookah at Summer House! (-₹120)',
        toastHi: 'समर हाउस कैफ़े का डबल-एप्पल मिंट हुक्का! (-₹120)',
        toastHr: 'लाउंज में मिंट हुक्का लगा लिया भाई! (-₹120)',
      },
      {
        id: 'cafe_dj',
        kind: 'jukebox',
        labelEn: 'DJ Console · Toggle Lounge Lights',
        labelHi: 'DJ कंसोल · पार्टी लाइट्स बदलें',
        labelHr: 'DJ कंसोल · पार्टी मूड चालू कर',
        x: 2005.2,
        z: 60,
        radius: 2.4,
        toastEn: 'Switched Hauz Khas lounge lighting & vibe!',
        toastHi: 'हौज़ ख़ास लाउंज पार्टी लाइट्स टॉगल हुईं!',
        toastHr: 'मौज कर दी भाई, पार्टी लाइट्स चालू!',
      },
    ],
  },
  {
    id: 'delhi_24x7_mart',
    nameEn: 'Delhi 24x7 Express Mart',
    nameHi: 'दिल्ली 24x7 एक्सप्रेस मार्ट',
    nameHr: 'दिल्ली 24x7 स्टोर',
    subtitleEn: 'Stocked shelves, chiller fridge, snack bar & ATM',
    entryX: -12.6,
    entryZ: -8.0,
    entryRadius: 3.4,
    doorFacing: 'px',
    doorSign: '24x7 MART & ATM · [E] ENTER',
    doorAccent: '#22c55e',
    exitReturnX: -11.2,
    exitReturnZ: -8.0,
    exitReturnHeading: Math.PI * 0.5,
    originX: 2000,
    originZ: 120,
    width: 13,
    depth: 11,
    height: 4.0,
    spawnX: 2004.8,
    spawnZ: 120,
    spawnHeading: Math.PI * 0.5,
    stations: [
      {
        id: 'mart_exit',
        kind: 'exit',
        labelEn: 'Exit to Hauz Khas Street',
        labelHi: 'बाहर सड़क पर जाएँ',
        labelHr: 'बाहर गली में चाल',
        x: 2005.6,
        z: 120,
        radius: 2.3,
        toastEn: 'Exited Delhi 24x7 Express Mart.',
        toastHi: '24x7 मार्ट से बाहर आए।',
        toastHr: 'स्टोर तै बाहर आ गया भाई!',
      },
      {
        id: 'mart_counter',
        kind: 'food',
        labelEn: 'Buy Energy Drink & Samosa (₹45)',
        labelHi: 'एनर्जी ड्रिंक और समोसा लें (₹45)',
        labelHr: 'एनर्जी ड्रिंक अर समोसा ले (₹45)',
        x: 1996.4,
        z: 123.3,
        radius: 2.6,
        cost: 45,
        healthRestore: 80,
        staminaRestore: 100,
        toastEn: 'Grabbed chilled Energy Drink & hot Samosa! (-₹45)',
        toastHi: 'ठंडी एनर्जी ड्रिंक और गरम समोसा लिया! (-₹45)',
        toastHr: 'समोसा अर ड्रिंक ले ली भाई! (-₹45)',
      },
      {
        id: 'mart_atm',
        kind: 'atm',
        labelEn: 'NCR Bank ATM (Withdraw ₹300 Bonus)',
        labelHi: 'ATM मशीन (₹300 नकद निकालें)',
        labelHr: 'ATM तै ₹300 रोकड़ा काढ़',
        x: 1994.6,
        z: 116.4,
        radius: 2.4,
        reward: 300,
        toastEn: 'ATM dispensed ₹300 crisp cash!',
        toastHi: 'ATM से ₹300 नकद मिले!',
        toastHr: 'ATM तै ₹300 आ गए भाई!',
      },
    ],
  },
];

export function getInteriorById(id: string | null): InteriorDef | null {
  if (!id) return null;
  return INTERIOR_DEFS.find((d) => d.id === id) ?? null;
}

export function findNearestInteriorEntry(x: number, z: number): InteriorDef | null {
  let best: InteriorDef | null = null;
  let bestDist = Infinity;
  for (const def of INTERIOR_DEFS) {
    const d = Math.hypot(x - def.entryX, z - def.entryZ);
    if (d < def.entryRadius && d < bestDist) {
      bestDist = d;
      best = def;
    }
  }
  return best;
}

export function findNearestInteriorStation(
  interiorId: InteriorId,
  x: number,
  z: number,
): InteriorStation | null {
  const def = getInteriorById(interiorId);
  if (!def) return null;
  let best: InteriorStation | null = null;
  let bestDist = Infinity;
  for (const st of def.stations) {
    const d = Math.hypot(x - st.x, z - st.z);
    if (d < st.radius && d < bestDist) {
      bestDist = d;
      best = st;
    }
  }
  return best;
}

export function clampPlayerToInterior(
  interiorId: InteriorId,
  x: number,
  z: number,
  radius = 0.5,
): { x: number; z: number } {
  const def = getInteriorById(interiorId);
  if (!def) return { x, z };
  const margin = radius + 0.35;
  const minX = def.originX - def.width * 0.5 + margin;
  const maxX = def.originX + def.width * 0.5 - margin;
  const minZ = def.originZ - def.depth * 0.5 + margin;
  const maxZ = def.originZ + def.depth * 0.5 - margin;
  return {
    x: Math.max(minX, Math.min(maxX, x)),
    z: Math.max(minZ, Math.min(maxZ, z)),
  };
}

export interface BuiltInteriors {
  root: THREE.Group;
  groups: Record<InteriorId, THREE.Group>;
  setActiveInterior: (id: InteriorId | null) => void;
  setCafePartyMode: (on: boolean) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

function makeRoomShell(
  group: THREE.Group,
  def: InteriorDef,
  floorMat: THREE.Material,
  wallMat: THREE.Material,
  ceilingMat: THREE.Material,
  trimMat: THREE.Material,
  disposableGeos: THREE.BufferGeometry[],
): void {
  const { originX: ox, originZ: oz, width: w, depth: d, height: h } = def;
  const floorGeo = new THREE.BoxGeometry(w, 0.2, d);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.set(ox, -0.1, oz);
  floor.receiveShadow = true;

  const ceilGeo = new THREE.BoxGeometry(w + 0.2, 0.2, d + 0.2);
  const ceil = new THREE.Mesh(ceilGeo, ceilingMat);
  ceil.position.set(ox, h + 0.1, oz);

  const wallThick = 0.28;
  const wallNSGeo = new THREE.BoxGeometry(w + wallThick * 2, h, wallThick);
  const wallEWGeo = new THREE.BoxGeometry(wallThick, h, d);

  const northWall = new THREE.Mesh(wallNSGeo, wallMat);
  northWall.position.set(ox, h * 0.5, oz - d * 0.5 - wallThick * 0.5);
  const southWall = new THREE.Mesh(wallNSGeo, wallMat);
  southWall.position.set(ox, h * 0.5, oz + d * 0.5 + wallThick * 0.5);
  const westWall = new THREE.Mesh(wallEWGeo, wallMat);
  westWall.position.set(ox - w * 0.5 - wallThick * 0.5, h * 0.5, oz);
  const eastWall = new THREE.Mesh(wallEWGeo, wallMat);
  eastWall.position.set(ox + w * 0.5 + wallThick * 0.5, h * 0.5, oz);

  // Baseboard / dado molding
  const dadoNSGeo = new THREE.BoxGeometry(w, 0.55, 0.08);
  const dadoEWGeo = new THREE.BoxGeometry(0.08, 0.55, d);
  const dN = new THREE.Mesh(dadoNSGeo, trimMat);
  dN.position.set(ox, 0.28, oz - d * 0.5 + 0.04);
  const dS = new THREE.Mesh(dadoNSGeo, trimMat);
  dS.position.set(ox, 0.28, oz + d * 0.5 - 0.04);
  const dW = new THREE.Mesh(dadoEWGeo, trimMat);
  dW.position.set(ox - w * 0.5 + 0.04, 0.28, oz);
  const dE = new THREE.Mesh(dadoEWGeo, trimMat);
  dE.position.set(ox + w * 0.5 - 0.04, 0.28, oz);

  group.add(floor, ceil, northWall, southWall, westWall, eastWall, dN, dS, dW, dE);
  disposableGeos.push(floorGeo, ceilGeo, wallNSGeo, wallEWGeo, dadoNSGeo, dadoEWGeo);
}

function makeCeilingFan(
  x: number,
  y: number,
  z: number,
  metalMat: THREE.Material,
  bladeMat: THREE.Material,
  disposableGeos: THREE.BufferGeometry[],
): THREE.Group {
  const fan = new THREE.Group();
  fan.position.set(x, y, z);
  const rodGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.55, 6);
  const rod = new THREE.Mesh(rodGeo, metalMat);
  rod.position.y = 0.28;
  const hubGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.14, 10);
  const hub = new THREE.Mesh(hubGeo, metalMat);
  const bladeGeo = new THREE.BoxGeometry(1.15, 0.03, 0.16);
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(bladeGeo, bladeMat);
    const angle = (i * Math.PI * 2) / 3;
    b.position.set(Math.cos(angle) * 0.66, 0, Math.sin(angle) * 0.66);
    b.rotation.y = -angle;
    fan.add(b);
  }
  fan.add(rod, hub);
  disposableGeos.push(rodGeo, hubGeo, bladeGeo);
  return fan;
}

function makeMarkerRing(
  x: number,
  z: number,
  color: number,
  radius: number,
  disposableGeos: THREE.BufferGeometry[],
  disposableMats: THREE.Material[],
): THREE.Mesh {
  const geo = new THREE.RingGeometry(radius - 0.18, radius, 24);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.78,
  });
  const ring = new THREE.Mesh(geo, mat);
  ring.position.set(x, 0.065, z);
  disposableGeos.push(geo);
  disposableMats.push(mat);
  return ring;
}

export function buildInteriors(
  outdoorRoot: THREE.Group,
  textures: WorldTextures,
  maxAnisotropy: number,
): BuiltInteriors {
  const root = new THREE.Group();
  root.visible = false;

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTexs: THREE.Texture[] = [];
  const ceilingFans: THREE.Group[] = [];

  // Shared materials for lean GPU memory
  const woodDarkMat = new THREE.MeshStandardMaterial({ color: 0x452817, roughness: 0.74 });
  const woodWarmMat = new THREE.MeshStandardMaterial({ color: 0x7c4d25, roughness: 0.68 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd99b1e, roughness: 0.28, metalness: 0.82 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x3b444f, roughness: 0.42, metalness: 0.72 });
  const cushionRedMat = new THREE.MeshStandardMaterial({ color: 0x9b2c2c, roughness: 0.88 });
  const cushionGoldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.84 });
  const rugMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.92 });
  const plantLeafMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.82 });
  const potMat = new THREE.MeshStandardMaterial({ color: 0xa45735, roughness: 0.88 });
  const whiteTrimMat = new THREE.MeshStandardMaterial({ color: 0xe5e0d5, roughness: 0.82 });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffefc1,
    emissive: 0xffb347,
    emissiveIntensity: 1.8,
  });
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe0f2fe,
    emissiveIntensity: 1.5,
  });
  const cafeNeonMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf97316,
    emissiveIntensity: 1.6,
  });
  disposableMats.push(
    woodDarkMat,
    woodWarmMat,
    brassMat,
    steelMat,
    cushionRedMat,
    cushionGoldMat,
    rugMat,
    plantLeafMat,
    potMat,
    whiteTrimMat,
    lampGlowMat,
    ledStripMat,
    cafeNeonMat,
  );

  // ---------------------------------------------------------------------------
  // 1. CHOUDHARY JAT KI HAWELI INTERIOR (x=2000, z=0)
  // ---------------------------------------------------------------------------
  const haweliDef = INTERIOR_DEFS[0];
  const haweliGrp = new THREE.Group();
  const haweliFloorMat = new THREE.MeshStandardMaterial({
    map: textures.cobblestone,
    color: 0xc2a382,
    roughness: 0.78,
  });
  const haweliWallMat = new THREE.MeshStandardMaterial({
    map: textures.sandstone,
    color: 0xe6d3b8,
    roughness: 0.88,
  });
  const haweliCeilMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.88 });
  disposableMats.push(haweliFloorMat, haweliWallMat, haweliCeilMat);
  makeRoomShell(haweliGrp, haweliDef, haweliFloorMat, haweliWallMat, haweliCeilMat, woodDarkMat, disposableGeos);

  // Warm interior lights
  const hLight = new THREE.PointLight(0xffcf87, 36, 22, 1.4);
  hLight.position.set(2000, 3.8, 0);
  const hFill = new THREE.AmbientLight(0xffe7c2, 0.75);
  haweliGrp.add(hLight, hFill);

  // Teak ceiling beams + spinning brass fan
  for (const bx of [-4.2, 0, 4.2]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 12), woodDarkMat);
    beam.position.set(2000 + bx, 4.46, 0);
    haweliGrp.add(beam);
  }
  const hFan = makeCeilingFan(2000, 4.05, 0, brassMat, woodDarkMat, disposableGeos);
  haweliGrp.add(hFan);
  ceilingFans.push(hFan);

  // Woven Dhurrie carpet
  const rug = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.04, 5.2), rugMat);
  rug.position.set(1999.8, 0.02, 0.3);
  haweliGrp.add(rug);

  // Diwan / Charpai Bed (Rest & Save)
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.45, 3.6), woodDarkMat);
  bedFrame.position.set(1995.2, 0.22, -3.8);
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.22, 3.35), cushionRedMat);
  mattress.position.set(1995.2, 0.56, -3.8);
  const bolster1 = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.9, 10), cushionGoldMat);
  bolster1.rotation.z = Math.PI / 2;
  bolster1.position.set(1995.2, 0.78, -5.05);
  haweliGrp.add(bedFrame, mattress, bolster1, makeMarkerRing(1995.2, -3.8, 0xfbbf24, 1.85, disposableGeos, disposableMats));

  // Brass Hookah Lounge Baithak
  const takht = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.42, 1.8), woodWarmMat);
  takht.position.set(2000, 0.21, -4.4);
  const takhtMat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 1.6), cushionGoldMat);
  takhtMat.position.set(2000, 0.49, -4.4);
  const hookahBase = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.52, 10), brassMat);
  hookahBase.position.set(2000, 0.26, -3.1);
  const hookahStem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.8, 8), brassMat);
  hookahStem.position.set(2000, 0.74, -3.1);
  haweliGrp.add(takht, takhtMat, hookahBase, hookahStem, makeMarkerRing(2000, -4.2, 0xf97316, 1.55, disposableGeos, disposableMats));

  // Steel Tijori Safe Vault
  const safeBody = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.2, 1.1), steelMat);
  safeBody.position.set(1994.1, 1.1, 3.6);
  const safeWheel = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 6, 12), brassMat);
  safeWheel.rotation.y = Math.PI / 2;
  safeWheel.position.set(1994.88, 1.15, 3.6);
  haweliGrp.add(safeBody, safeWheel, makeMarkerRing(1994.4, 3.6, 0x22c55e, 1.45, disposableGeos, disposableMats));

  // Teak Wardrobe (Opens Garage)
  const wardrobe = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 0.9), woodDarkMat);
  wardrobe.position.set(2002.6, 1.4, 5.4);
  const mirrorTex = createSignboardTexture('JAT WARDROBE · GARAGE', '#1f2937', '#fbbf24', maxAnisotropy);
  disposableTexs.push(mirrorTex);
  const wardrobeSign = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.45), new THREE.MeshBasicMaterial({ map: mirrorTex }));
  wardrobeSign.rotation.y = Math.PI;
  wardrobeSign.position.set(2002.6, 2.3, 4.93);
  haweliGrp.add(wardrobe, wardrobeSign, makeMarkerRing(2002.6, 4.7, 0x38bdf8, 1.45, disposableGeos, disposableMats));

  // Wooden Dining Table + Brass Lota & Thali
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.6), woodWarmMat);
  tableTop.position.set(1999.6, 0.82, 2.2);
  for (const [lx, lz] of [[-1.1, -0.6], [1.1, -0.6], [-1.1, 0.6], [1.1, 0.6]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, 0.14), woodDarkMat);
    leg.position.set(1999.6 + lx, 0.4, 2.2 + lz);
    haweliGrp.add(leg);
  }
  const thali = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.04, 14), brassMat);
  thali.position.set(1999.2, 0.91, 2.2);
  const lota = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), brassMat);
  lota.position.set(2000.1, 0.98, 2.1);
  haweliGrp.add(tableTop, thali, lota, makeMarkerRing(1999.6, 2.2, 0xfacc15, 1.65, disposableGeos, disposableMats));

  // Glowing Jharokha arched daylight windows on West Wall with teak lattice mullions
  const mullionVGeo = new THREE.BoxGeometry(0.16, 1.82, 0.06);
  const mullionHGeo = new THREE.BoxGeometry(0.16, 0.06, 1.44);
  const sillGeo = new THREE.BoxGeometry(0.24, 0.09, 1.56);
  disposableGeos.push(mullionVGeo, mullionHGeo, sillGeo);
  for (const wz of [-2.2, 2.2]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.8, 1.4), lampGlowMat);
    winFrame.position.set(1993.08, 2.35, wz);
    const frameTop = new THREE.Mesh(sillGeo, woodDarkMat);
    frameTop.position.set(1993.12, 3.26, wz);
    const frameBot = new THREE.Mesh(sillGeo, woodDarkMat);
    frameBot.position.set(1993.12, 1.44, wz);
    haweliGrp.add(winFrame, frameTop, frameBot);
    for (const mz of [-0.68, -0.24, 0.24, 0.68]) {
      const barV = new THREE.Mesh(mullionVGeo, woodDarkMat);
      barV.position.set(1993.12, 2.35, wz + mz);
      haweliGrp.add(barV);
    }
    for (const my of [-0.36, 0.28]) {
      const barH = new THREE.Mesh(mullionHGeo, woodDarkMat);
      barH.position.set(1993.12, 2.35 + my, wz);
      haweliGrp.add(barH);
    }
  }

  // Carved Main Door (Exit)
  const hDoor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.8, 2.1), woodDarkMat);
  hDoor.position.set(2006.92, 1.4, 0);
  const hDoorSignTex = createSignboardTexture('EXIT TO COURTYARD [E]', '#2a160c', '#fbbf24', maxAnisotropy);
  disposableTexs.push(hDoorSignTex);
  const hDoorSign = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.45), new THREE.MeshBasicMaterial({ map: hDoorSignTex }));
  hDoorSign.rotation.y = -Math.PI / 2;
  hDoorSign.position.set(2006.78, 3.05, 0);
  haweliGrp.add(hDoor, hDoorSign, makeMarkerRing(2006.1, 0, 0xfbbf24, 1.4, disposableGeos, disposableMats));

  // Indoor decorative potted plant
  const potH = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.55, 8), potMat);
  potH.position.set(2005.2, 0.28, -4.6);
  const leafH = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), plantLeafMat);
  leafH.position.set(2005.2, 0.92, -4.6);
  haweliGrp.add(potH, leafH);

  // Framed wall sign above hookah baithak
  const hPosterTex = createSignboardTexture('CHOUDHARY HAWELI · EST 1962', '#3f1d0d', '#fde68a', maxAnisotropy);
  disposableTexs.push(hPosterTex);
  const hPoster = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.95), new THREE.MeshBasicMaterial({ map: hPosterTex }));
  hPoster.position.set(2000, 2.85, -5.92);
  haweliGrp.add(hPoster);

  // ---------------------------------------------------------------------------
  // 2. SUMMER HOUSE CAFE & LOUNGE (x=2000, z=60)
  // ---------------------------------------------------------------------------
  const cafeDef = INTERIOR_DEFS[1];
  const cafeGrp = new THREE.Group();
  const cafeFloorMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    color: 0x3b3532,
    roughness: 0.48,
  });
  const cafeWallMat = new THREE.MeshStandardMaterial({
    map: textures.sandstone,
    color: 0x8b4c39,
    roughness: 0.86,
  });
  const cafeCeilMat = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.88 });
  disposableMats.push(cafeFloorMat, cafeWallMat, cafeCeilMat);
  makeRoomShell(cafeGrp, cafeDef, cafeFloorMat, cafeWallMat, cafeCeilMat, steelMat, disposableGeos);

  const cLight = new THREE.PointLight(0xffb870, 38, 22, 1.3);
  cLight.position.set(2000, 3.6, 60);
  const cPartyLight = new THREE.PointLight(0xf97316, 22, 18, 1.4);
  cPartyLight.position.set(2004.5, 3.0, 60);
  const cAmb = new THREE.AmbientLight(0xd9b89c, 0.65);
  cafeGrp.add(cLight, cPartyLight, cAmb);

  for (const fx of [1997.4, 2002.6]) {
    const cf = makeCeilingFan(fx, 3.9, 60, steelMat, woodDarkMat, disposableGeos);
    cafeGrp.add(cf);
    ceilingFans.push(cf);
  }

  // Hanging Edison pendant lights
  for (const px of [1998.5, 2001.5, 2004.2]) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lampGlowMat);
    bulb.position.set(px, 3.2, 56.6);
    cafeGrp.add(bulb);
  }

  // Glowing Espresso Bar Counter & Machine
  const barBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.15, 1.35), woodDarkMat);
  barBase.position.set(2003.4, 0.58, 55.8);
  const barTop = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.12, 1.55), whiteTrimMat);
  barTop.position.set(2003.4, 1.18, 55.8);
  const espresso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.62), steelMat);
  espresso.position.set(2002.2, 1.58, 55.7);
  const pastryCase = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.65, 0.72),
    new THREE.MeshPhysicalMaterial({ color: 0xffe8c2, roughness: 0.15, transparent: true, opacity: 0.58 }),
  );
  pastryCase.position.set(2004.5, 1.55, 55.7);
  disposableMats.push(pastryCase.material as THREE.Material);
  const barGlow = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.1, 0.1), cafeNeonMat);
  barGlow.position.set(2003.4, 0.25, 56.5);
  cafeGrp.add(barBase, barTop, espresso, pastryCase, barGlow, makeMarkerRing(2003.4, 57.1, 0xf97316, 1.6, disposableGeos, disposableMats));

  // Neon Summer House Sign
  const cafeNeonTex = createSignboardTexture('SUMMER HOUSE CAFE · HKV', '#1c1917', '#fb923c', maxAnisotropy);
  disposableTexs.push(cafeNeonTex);
  const cafeSign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.95), new THREE.MeshBasicMaterial({ map: cafeNeonTex }));
  cafeSign.position.set(2002.2, 3.1, 54.08);
  cafeGrp.add(cafeSign);

  // Shisha Lounge Booth + Brass Hookah
  const boothSofa = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 1.2), cushionRedMat);
  boothSofa.position.set(2003.6, 0.42, 65.1);
  const boothTable = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 1.0), woodWarmMat);
  boothTable.position.set(2003.6, 0.32, 63.6);
  const cHookah = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 10), brassMat);
  cHookah.position.set(2003.6, 0.9, 63.6);
  cafeGrp.add(boothSofa, boothTable, cHookah, makeMarkerRing(2003.6, 63.2, 0xf97316, 1.55, disposableGeos, disposableMats));

  // Dining booths along west side
  for (const bz of [56.2, 63.8]) {
    const dt = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.72, 1.1), woodWarmMat);
    dt.position.set(1997.4, 0.36, bz);
    const ch1 = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.46, 0.5), cushionGoldMat);
    ch1.position.set(1997.4, 0.23, bz - 0.95);
    const ch2 = ch1.clone();
    ch2.position.z = bz + 0.95;
    cafeGrp.add(dt, ch1, ch2);
  }

  // DJ Console Booth
  const djDesk = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.08, 2.8), steelMat);
  djDesk.position.set(2006.0, 0.54, 60);
  const djStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 2.5), cafeNeonMat);
  djStrip.position.set(2005.32, 0.92, 60);
  cafeGrp.add(djDesk, djStrip, makeMarkerRing(2005.0, 60, 0xa855f7, 1.45, disposableGeos, disposableMats));

  // Exit Door
  const cDoor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.75, 2.1), steelMat);
  cDoor.position.set(1993.08, 1.38, 60);
  const cDoorTex = createSignboardTexture('EXIT TO HKV STREET [E]', '#18181b', '#f97316', maxAnisotropy);
  disposableTexs.push(cDoorTex);
  const cDoorSign = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.45), new THREE.MeshBasicMaterial({ map: cDoorTex }));
  cDoorSign.rotation.y = Math.PI / 2;
  cDoorSign.position.set(1993.22, 3.0, 60);
  cafeGrp.add(cDoor, cDoorSign, makeMarkerRing(1993.9, 60, 0xfbbf24, 1.4, disposableGeos, disposableMats));

  // ---------------------------------------------------------------------------
  // 3. DELHI 24x7 EXPRESS MART (x=2000, z=120)
  // ---------------------------------------------------------------------------
  const martDef = INTERIOR_DEFS[2];
  const martGrp = new THREE.Group();
  const martFloorMat = new THREE.MeshStandardMaterial({ color: 0x8e9aa6, roughness: 0.55 });
  const martWallMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });
  const martCeilMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const martGreenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });
  disposableMats.push(martFloorMat, martWallMat, martCeilMat, martGreenMat);
  makeRoomShell(martGrp, martDef, martFloorMat, martWallMat, martCeilMat, martGreenMat, disposableGeos);

  const mLight = new THREE.PointLight(0xffffff, 18, 22, 1.3);
  mLight.position.set(2000, 3.5, 120);
  const mAmb = new THREE.AmbientLight(0xdce6f2, 0.58);
  martGrp.add(mLight, mAmb);

  // LED Ceiling Panels
  for (const lz of [117.6, 122.4]) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.08, 0.42), ledStripMat);
    led.position.set(2000, 3.92, lz);
    martGrp.add(led);
  }

  // Stocked Retail Gondola Aisles (shelf ledges + double-sided snacks, atta bags & cartons)
  const stockColors = [0xef4444, 0xf59e0b, 0x3b82f6, 0x10b981, 0xa855f7];
  const stockMats = stockColors.map((hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55 }));
  disposableMats.push(...stockMats);
  const boxGeo = new THREE.BoxGeometry(0.42, 0.34, 0.28);
  const bottleGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.32, 8);
  const ledgeGeo = new THREE.BoxGeometry(4.28, 0.05, 0.94);
  const chillerRackGeo = new THREE.BoxGeometry(3.92, 0.05, 0.26);
  const chillerCanGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.28, 8);
  disposableGeos.push(boxGeo, bottleGeo, ledgeGeo, chillerRackGeo, chillerCanGeo);
  for (const az of [118.2, 121.0]) {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.5, 0.2), steelMat);
    rack.position.set(2000.4, 0.75, az);
    martGrp.add(rack);
    for (const ly of [0.46, 0.98, 1.5]) {
      const ledge = new THREE.Mesh(ledgeGeo, steelMat);
      ledge.position.set(2000.4, ly, az);
      martGrp.add(ledge);
    }
    for (let i = 0; i < 6; i++) {
      const px = 1998.8 + i * 0.62;
      for (const side of [-1, 1]) {
        const pz = az + side * 0.31;
        const boxTop = new THREE.Mesh(boxGeo, stockMats[(i + (side > 0 ? 0 : 3)) % stockMats.length]);
        boxTop.position.set(px, 1.7, pz);
        const boxMid = new THREE.Mesh(i % 2 === 0 ? bottleGeo : boxGeo, stockMats[(i + 2 + (side > 0 ? 0 : 1)) % stockMats.length]);
        boxMid.position.set(px, 1.18, pz);
        const boxLow = new THREE.Mesh(boxGeo, stockMats[(i + 4) % stockMats.length]);
        boxLow.position.set(px, 0.66, pz);
        martGrp.add(boxTop, boxMid, boxLow);
      }
    }
  }

  // Glass Beverage Chiller Fridge along North Wall with horizontal racks & drink rows
  const fridgeBody = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.5, 0.42), steelMat);
  fridgeBody.position.set(1999.8, 1.25, 114.78);
  const fridgeBackGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(4.0, 2.1),
    new THREE.MeshBasicMaterial({ color: 0xe0f2fe }),
  );
  fridgeBackGlow.position.set(1999.8, 1.3, 115.01);
  const fridgeSideL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 0.85), steelMat);
  fridgeSideL.position.set(1997.69, 1.25, 115.08);
  const fridgeSideR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 0.85), steelMat);
  fridgeSideR.position.set(2001.91, 1.25, 115.08);
  const fridgeGlass = new THREE.Mesh(
    new THREE.BoxGeometry(4.04, 2.12, 0.05),
    new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.1, emissive: 0x0284c7, emissiveIntensity: 0.18, transparent: true, opacity: 0.24 }),
  );
  fridgeGlass.position.set(1999.8, 1.3, 115.48);
  disposableMats.push(fridgeBackGlow.material as THREE.Material, fridgeGlass.material as THREE.Material);
  martGrp.add(fridgeBody, fridgeBackGlow, fridgeSideL, fridgeSideR, fridgeGlass);
  for (const ry of [0.68, 1.16, 1.64, 2.1]) {
    const cRack = new THREE.Mesh(chillerRackGeo, steelMat);
    cRack.position.set(1999.8, ry, 115.22);
    martGrp.add(cRack);
    for (let c = 0; c < 10; c++) {
      const can = new THREE.Mesh(chillerCanGeo, stockMats[(c + Math.round(ry * 3)) % stockMats.length]);
      can.position.set(1998.1 + c * 0.37, ry + 0.17, 115.24);
      martGrp.add(can);
    }
  }

  // Cashier / Snack Counter
  const cDesk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.05, 1.1), martGreenMat);
  cDesk.position.set(1996.4, 0.52, 124.2);
  const posMonitor = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 0.14), steelMat);
  posMonitor.position.set(1996.0, 1.26, 124.1);
  martGrp.add(cDesk, posMonitor, makeMarkerRing(1996.4, 123.1, 0x22c55e, 1.5, disposableGeos, disposableMats));

  // ATM Cash Machine Alcove
  const atmBody = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.15, 0.85), steelMat);
  atmBody.position.set(1994.0, 1.08, 116.4);
  const atmTex = createSignboardTexture('NCR ATM · CASH', '#0c4a6e', '#7dd3fc', maxAnisotropy);
  disposableTexs.push(atmTex);
  const atmScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.48), new THREE.MeshBasicMaterial({ map: atmTex }));
  atmScreen.rotation.y = Math.PI / 2;
  atmScreen.position.set(1994.46, 1.48, 116.4);
  martGrp.add(atmBody, atmScreen, makeMarkerRing(1994.8, 116.4, 0x38bdf8, 1.4, disposableGeos, disposableMats));

  // 24x7 Banner Sign
  const martTex = createSignboardTexture('DELHI 24x7 EXPRESS MART', '#14532d', '#fde047', maxAnisotropy);
  disposableTexs.push(martTex);
  const martSign = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 0.85), new THREE.MeshBasicMaterial({ map: martTex }));
  martSign.rotation.y = Math.PI;
  martSign.position.set(2000.2, 3.0, 125.42);
  martGrp.add(martSign);

  // Exit Sliding Door
  const mDoor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.6, 2.0), martGreenMat);
  mDoor.position.set(2006.42, 1.3, 120);
  const mDoorTex = createSignboardTexture('EXIT TO STREET [E]', '#052e16', '#86efac', maxAnisotropy);
  disposableTexs.push(mDoorTex);
  const mDoorSign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.42), new THREE.MeshBasicMaterial({ map: mDoorTex }));
  mDoorSign.rotation.y = -Math.PI / 2;
  mDoorSign.position.set(2006.28, 2.9, 120);
  martGrp.add(mDoor, mDoorSign, makeMarkerRing(2005.6, 120, 0x22c55e, 1.35, disposableGeos, disposableMats));

  const groups: Record<InteriorId, THREE.Group> = {
    haweli_interior: haweliGrp,
    summer_house_cafe: cafeGrp,
    delhi_24x7_mart: martGrp,
  };
  haweliGrp.visible = false;
  cafeGrp.visible = false;
  martGrp.visible = false;
  root.add(haweliGrp, cafeGrp, martGrp);

  // ---------------------------------------------------------------------------
  // OUTDOOR WALK-IN DOORWAY MARKERS (Attached to outdoorRoot so visible on street)
  // ---------------------------------------------------------------------------
  const doorRingGeo = new THREE.RingGeometry(1.15, 1.48, 24);
  doorRingGeo.rotateX(-Math.PI / 2);
  disposableGeos.push(doorRingGeo);
  for (const def of INTERIOR_DEFS) {
    const ringMat = new THREE.MeshBasicMaterial({
      color: def.doorAccent,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const ring = new THREE.Mesh(doorRingGeo, ringMat);
    ring.position.set(def.entryX, 0.14, def.entryZ);
    outdoorRoot.add(ring);

    const frameMat = new THREE.MeshStandardMaterial({
      color: def.doorAccent,
      emissive: def.doorAccent,
      emissiveIntensity: 0.55,
      roughness: 0.4,
    });
    const signTex = createSignboardTexture(def.doorSign, '#111827', def.doorAccent, maxAnisotropy);
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    const signPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.58), signMat);
    const doorRect = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.75, 1.85), woodDarkMat);
    const archBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 2.15), frameMat);

    const doorGrp = new THREE.Group();
    doorGrp.position.set(def.entryX, 0, def.entryZ);
    if (def.doorFacing === 'px') {
      doorRect.position.set(-0.95, 1.38, 0);
      archBar.position.set(-0.92, 2.82, 0);
      signPlane.rotation.y = Math.PI / 2;
      signPlane.position.set(-0.82, 3.25, 0);
    } else if (def.doorFacing === 'nx') {
      doorRect.position.set(0.95, 1.38, 0);
      archBar.position.set(0.92, 2.82, 0);
      signPlane.rotation.y = -Math.PI / 2;
      signPlane.position.set(0.82, 3.25, 0);
    }
    doorGrp.add(doorRect, archBar, signPlane);
    outdoorRoot.add(doorGrp);

    disposableMats.push(ringMat, frameMat, signMat);
    disposableTexs.push(signTex);
  }

  let partyMode = false;
  let elapsed = 0;

  return {
    root,
    groups,
    setActiveInterior: (id) => {
      root.visible = id !== null;
      haweliGrp.visible = id === 'haweli_interior';
      cafeGrp.visible = id === 'summer_house_cafe';
      martGrp.visible = id === 'delhi_24x7_mart';
    },
    setCafePartyMode: (on) => {
      partyMode = on;
    },
    update: (dt) => {
      if (!root.visible) return;
      elapsed += dt;
      for (const f of ceilingFans) {
        f.rotation.y += dt * 4.5;
      }
      if (partyMode && cafeGrp.visible) {
        const hue = (elapsed * 0.45) % 1;
        cPartyLight.color.setHSL(hue, 0.9, 0.55);
        cPartyLight.intensity = 34 + Math.sin(elapsed * 8) * 10;
        cafeNeonMat.emissive.setHSL(hue, 0.9, 0.55);
      } else {
        cPartyLight.color.setHex(0xf97316);
        cPartyLight.intensity = 18;
        cafeNeonMat.emissive.setHex(0xf97316);
      }
    },
    dispose: () => {
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
      for (const t of disposableTexs) t.dispose();
    },
  };
}
