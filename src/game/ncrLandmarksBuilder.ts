import * as THREE from 'three';
import { HAWELI_SAFEHOUSE, KHET_BOUNDS } from './farming';
import {
  FLYOVERS,
  HIGHWAY_GANTRIES,
  INTERACTIVE_SPOTS,
  OUTER_KHETS,
  YAMUNA_RIVER,
  getGroundHeightAt,
  isPointInYamuna,
} from './worldFeatures';
import { BUILDINGS, isPointOnRoad } from './worldLayout';
import type { WorldTextures } from './textures';

export interface NcrLandmarksHandle {
  group: THREE.Group;
  update: (dt: number, elapsed: number) => void;
  triggerHookahSmoke: (x: number, y: number, z: number) => void;
  triggerTrainSteam: () => void;
  dispose: () => void;
}

function makeGantryTexture(titleHi: string, titleEn: string, subText: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Classic NHAI Indian Highway emerald green
    ctx.fillStyle = '#065f46';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Reflective crisp white outer border
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 10;
    ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.font = 'bold 52px "Noto Sans Devanagari", "Outfit", sans-serif';
    ctx.fillText(titleHi, 512, 86);

    ctx.font = 'bold 42px "Outfit", sans-serif';
    ctx.fillText(titleEn, 512, 150);

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 30px "Outfit", sans-serif';
    ctx.fillText(subText, 512, 206);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeFoodBoardTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#b45309';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 34px "Outfit", sans-serif';
    ctx.fillText(label.toUpperCase().slice(0, 24), 256, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSmokeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255,255,255,0.92)');
    grad.addColorStop(0.55, 'rgba(235,235,235,0.42)');
    grad.addColorStop(1, 'rgba(220,220,220,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(canvas);
}

function makeOrganicLawnTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#3f6d34';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 65; i++) {
      const cx = Math.random() * 256;
      const cy = Math.random() * 256;
      const rad = 18 + Math.random() * 44;
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      g.addColorStop(0, Math.random() > 0.45 ? 'rgba(78, 122, 52, 0.28)' : 'rgba(42, 74, 34, 0.28)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle =
        Math.random() > 0.5 ? 'rgba(104, 148, 66, 0.28)' : 'rgba(38, 64, 30, 0.28)';
      ctx.beginPath();
      ctx.arc(Math.random() * 256, Math.random() * 256, 0.6 + Math.random() * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

export function buildNcrLandmarksAndInfill(
  isSoftwareGl: boolean,
  textures?: WorldTextures,
): NcrLandmarksHandle {
  const facadeTex = textures?.buildingFacade;
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // --- 1. YAMUNA RIVER (North–South East Delhi Corridor) ---
  const yamunaMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e5c6b,
      roughness: 0.14,
      metalness: 0.25,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
    }),
  );
  const riverGeo = trackGeo(
    new THREE.PlaneGeometry(YAMUNA_RIVER.width, YAMUNA_RIVER.maxZ - YAMUNA_RIVER.minZ, 12, 36),
  );
  riverGeo.rotateX(-Math.PI / 2);
  const riverMesh = new THREE.Mesh(riverGeo, yamunaMat);
  riverMesh.position.set(YAMUNA_RIVER.centerX, 0.05, 0);
  group.add(riverMesh);

  // Sandy riverbanks on both sides of Yamuna
  const bankMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb79b73, roughness: 0.96 }));
  const bankGeo = trackGeo(new THREE.BoxGeometry(10, 0.18, YAMUNA_RIVER.maxZ - YAMUNA_RIVER.minZ));
  for (const side of [-1, 1]) {
    const bank = new THREE.Mesh(bankGeo, bankMat);
    bank.position.set(YAMUNA_RIVER.centerX + side * (YAMUNA_RIVER.width * 0.5 + 4.5), 0.02, 0);
    group.add(bank);
  }

  // Wooden Ghat Boat floating on Yamuna
  const boatGroup = new THREE.Group();
  const boatMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85 }));
  const boatHull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.7, 7.5)), boatMat);
  boatHull.position.y = 0.25;
  boatGroup.add(boatHull);
  boatGroup.position.set(YAMUNA_RIVER.centerX - 6, 0.12, -190);
  group.add(boatGroup);

  // --- 2. ELEVATED DRIVEABLE FLYOVERS & SIGNATURE BRIDGE ---
  // Dedicated non-stretched aggregate asphalt texture for thin flyover deck segments
  const flyCanvas = document.createElement('canvas');
  flyCanvas.width = 256;
  flyCanvas.height = 256;
  const fCtx = flyCanvas.getContext('2d');
  if (fCtx) {
    fCtx.fillStyle = '#474340';
    fCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const gx = Math.random() * 256;
      const gy = Math.random() * 256;
      const v = 54 + Math.floor(Math.random() * 44);
      fCtx.fillStyle = `rgb(${v + 4}, ${v + 1}, ${v - 2})`;
      fCtx.fillRect(gx, gy, 1.5, 1.5);
    }
    // Crisp white edge shoulder lines
    fCtx.fillStyle = 'rgba(241, 245, 249, 0.7)';
    fCtx.fillRect(0, 10, 256, 8);
    fCtx.fillRect(0, 238, 256, 8);
    // Dashed lane divider
    fCtx.fillStyle = 'rgba(250, 204, 21, 0.85)';
    fCtx.fillRect(28, 124, 92, 8);
    fCtx.fillRect(156, 124, 72, 8);
  }
  const flyAsphaltMap = new THREE.CanvasTexture(flyCanvas);
  flyAsphaltMap.colorSpace = THREE.SRGBColorSpace;
  flyAsphaltMap.wrapS = THREE.RepeatWrapping;
  flyAsphaltMap.wrapT = THREE.RepeatWrapping;
  texs.push(flyAsphaltMap);

  const deckAsphaltMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: flyAsphaltMap,
      roughness: 0.9,
      metalness: 0.03,
    }),
  );
  const pierMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8e8271, roughness: 0.88 }));
  const railYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.6 }));
  const steelWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.45 }));

  for (const f of FLYOVERS) {
    const totalHalf = f.deckLength * 0.5 + f.rampLength;
    const segments = 26;
    const step = (totalHalf * 2) / segments;
    const slabGeo = trackGeo(
      new THREE.BoxGeometry(f.axis === 'x' ? step + 0.55 : f.width, 0.65, f.axis === 'x' ? f.width : step + 0.55),
    );
    const guardGeo = trackGeo(
      new THREE.BoxGeometry(f.axis === 'x' ? step + 0.45 : 0.45, 0.9, f.axis === 'x' ? 0.45 : step + 0.45),
    );

    for (let i = 0; i < segments; i++) {
      const s = -totalHalf + (i + 0.5) * step;
      const sx = f.axis === 'x' ? f.centerX + s : f.centerX;
      const sz = f.axis === 'x' ? f.centerZ : f.centerZ + s;
      const y = getGroundHeightAt(sx, sz);

      // Pitch along slope
      const sAhead = s + 0.8;
      const sBehind = s - 0.8;
      const yAhead = getGroundHeightAt(
        f.axis === 'x' ? f.centerX + sAhead : f.centerX,
        f.axis === 'x' ? f.centerZ : f.centerZ + sAhead,
      );
      const yBehind = getGroundHeightAt(
        f.axis === 'x' ? f.centerX + sBehind : f.centerX,
        f.axis === 'x' ? f.centerZ : f.centerZ + sBehind,
      );
      const slope = Math.atan2(yAhead - yBehind, 1.6);

      const slab = new THREE.Mesh(slabGeo, deckAsphaltMat);
      slab.position.set(sx, y - 0.25, sz);
      if (f.axis === 'x') slab.rotation.z = slope;
      else slab.rotation.x = -slope;
      slab.receiveShadow = !isSoftwareGl;
      group.add(slab);

      for (const side of [-1, 1]) {
        const gMesh = new THREE.Mesh(guardGeo, i % 2 === 0 ? railYellowMat : pierMat);
        const gx = f.axis === 'x' ? sx : sx + side * (f.width * 0.48);
        const gz = f.axis === 'x' ? sz + side * (f.width * 0.48) : sz;
        gMesh.position.set(gx, y + 0.45, gz);
        if (f.axis === 'x') gMesh.rotation.z = slope;
        else gMesh.rotation.x = -slope;
        group.add(gMesh);
      }

      // Concrete piers supporting elevated deck
      if (y > 1.8 && i % 4 === 0) {
        for (const side of [-0.3, 0.3]) {
          const pier = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(0.9, 1.15, y, 8)),
            pierMat,
          );
          pier.position.set(
            f.axis === 'x' ? sx : sx + side * f.width,
            y * 0.5 - 0.3,
            f.axis === 'x' ? sz + side * f.width : sz,
          );
          group.add(pier);
        }
      }
    }

    // Iconic slanted white pylon + stay cables on Signature Bridge!
    if (f.id === 'flyover_signature') {
      const pylon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 54, 4.2)), steelWhiteMat);
      pylon.position.set(f.centerX - 18, 25, f.centerZ);
      pylon.rotation.z = -0.32;
      group.add(pylon);

      const cableMat = trackMat(new THREE.LineBasicMaterial({ color: 0xe2e8f0 }));
      for (let c = 0; c < 6; c++) {
        const anchorX = f.centerX - 18 + (c + 1) * 9.5;
        const topX = f.centerX - 10 + c * 0.4;
        const topY = 38 - c * 2.5;
        for (const cz of [f.centerZ - f.width * 0.46, f.centerZ + f.width * 0.46]) {
          const pts = [
            new THREE.Vector3(topX, topY, f.centerZ),
            new THREE.Vector3(anchorX, f.height + 0.5, cz),
          ];
          const lineGeo = trackGeo(new THREE.BufferGeometry().setFromPoints(pts));
          group.add(new THREE.Line(lineGeo, cableMat));
        }
      }
    }
  }

  // --- 3. BILINGUAL GREEN HIGHWAY GANTRY SIGNS ---
  const gantryPoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.55 }),
  );
  for (const g of HIGHWAY_GANTRIES) {
    const gGroup = new THREE.Group();
    gGroup.position.set(g.x, 0, g.z);
    gGroup.rotation.y = g.rotationY;

    const halfW = g.width * 0.5 + 1.8;
    for (const sx of [-halfW, halfW]) {
      const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.35, 9.2, 8)), gantryPoleMat);
      leg.position.set(sx, 4.6, 0);
      gGroup.add(leg);
    }
    const truss = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(halfW * 2 + 0.5, 0.45, 0.45)), gantryPoleMat);
    truss.position.y = 8.4;
    gGroup.add(truss);

    const gTex = makeGantryTexture(g.titleHi, g.titleEn, g.subText);
    texs.push(gTex);
    const boardMat = trackMat(
      new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.48, metalness: 0.1 }),
    );
    const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(Math.min(18, g.width * 0.78), 3.6, 0.25)), boardMat);
    board.position.y = 8.2;
    gGroup.add(board);
    group.add(gGroup);
  }

  // --- 4. NATIONAL RAIL MUSEUM (Chanakyapuri: Vintage Fairy Queen Steam Engine) ---
  const rmGroup = new THREE.Group();
  rmGroup.position.set(-178, 0, -245);

  // Concrete footpath/platform surface (textured PBR)
  let rmPlatMap: THREE.Texture | null = null;
  if (textures?.footpath) {
    rmPlatMap = textures.footpath.clone();
    rmPlatMap.repeat.set(5, 3);
    rmPlatMap.needsUpdate = true;
    texs.push(rmPlatMap);
  }
  const rmPlatform = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(36, 0.45, 22)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: rmPlatMap ? 0xd6cfc2 : 0x9b8c78,
        map: rmPlatMap,
        roughness: 0.92,
      }),
    ),
  );
  rmPlatform.position.y = 0.2;
  rmGroup.add(rmPlatform);

  const railSteelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.35 }));
  for (const rz of [-1.2, 1.2]) {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(32, 0.18, 0.18)), railSteelMat);
    rail.position.set(0, 0.52, rz);
    rmGroup.add(rail);
  }
  const sleeperMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x573b26, roughness: 0.92 }));
  for (let i = -14; i <= 14; i += 2) {
    const sl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.12, 3.3)), sleeperMat);
    sl.position.set(i, 0.46, 0);
    rmGroup.add(sl);
  }

  // Vintage Fairy Queen Steam Locomotive!
  const locoGroup = new THREE.Group();
  locoGroup.position.set(-3, 0.55, 0);
  const locoBlack = trackMat(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45, metalness: 0.55 }));
  const locoRed = trackMat(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.48, metalness: 0.25 }));
  const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.85 }));
  const coachGreen = trackMat(new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.65 }));

  const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5, 0.7, 3.1)), locoRed);
  chassis.position.y = 0.85;
  const boiler = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 6.4, 16)), locoBlack);
  boiler.rotation.z = Math.PI / 2;
  boiler.position.set(-0.6, 2.25, 0);
  const chimney = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.38, 0.28, 1.9, 12)), locoBlack);
  chimney.position.set(-2.9, 3.7, 0);
  const steamDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.62, 14, 12)), brassMat);
  steamDome.position.set(-0.3, 3.35, 0);
  const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 3.2, 3.2)), coachGreen);
  cab.position.set(3.2, 2.75, 0);
  const cabRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.24, 3.6)), locoBlack);
  cabRoof.position.set(3.2, 4.45, 0);
  const headlamp = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.4, 12)),
    trackMat(new THREE.MeshBasicMaterial({ color: 0xfef08a })),
  );
  headlamp.rotation.z = Math.PI / 2;
  headlamp.position.set(-3.95, 2.7, 0);
  locoGroup.add(chassis, boiler, chimney, steamDome, cab, cabRoof, headlamp);

  for (const wx of [-3.4, -1.2, 1.0, 3.4]) {
    for (const wz of [-1.45, 1.45]) {
      const wheel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.68, 0.68, 0.28, 14)), locoRed);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.68, wz);
      locoGroup.add(wheel);
    }
  }
  rmGroup.add(locoGroup);

  // Manicured green park lawn around Rail Museum (organic grass grain texture)
  const lawnTex = makeOrganicLawnTexture();
  texs.push(lawnTex);
  const lawnMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: lawnTex, roughness: 0.94 }),
  );
  const rmLawn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(58, 0.14, 42)), lawnMat);
  rmLawn.position.y = 0.04;
  rmGroup.add(rmLawn);

  // Heritage Wooden Passenger Carriage behind Locomotive (with bright cream windows)
  const coach = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.8, 3.1, 3.0)), coachGreen);
  coach.position.set(8.6, 2.6, 0);
  const coachWinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.35 }));
  for (const wx of [5.4, 7.5, 9.6, 11.7]) {
    const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.95, 3.08)), coachWinMat);
    win.position.set(wx, 2.85, 0);
    rmGroup.add(win);
  }
  const coachRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.2, 0.35, 3.3)), locoBlack);
  coachRoof.position.set(8.6, 4.25, 0);
  rmGroup.add(coach, coachRoof);

  const rmSignTex = makeFoodBoardTexture('NATIONAL RAIL MUSEUM');
  texs.push(rmSignTex);
  const rmSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(9.5, 2.2, 0.28)),
    trackMat(new THREE.MeshStandardMaterial({ map: rmSignTex })),
  );
  rmSign.position.set(0, 6.2, -9.2);
  rmGroup.add(rmSign);
  group.add(rmGroup);

  // --- 5. LOTUS TEMPLE (Kalkaji / East of Saket) ---
  const lotusGroup = new THREE.Group();
  lotusGroup.position.set(318, 0, 210);
  const lotusLawn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(36, 36, 0.14, 28)), lawnMat);
  lotusLawn.position.y = 0.04;
  lotusGroup.add(lotusLawn);
  const poolMat = trackMat(new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, roughness: 0.1, clearcoat: 0.9 }));
  const pool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(24, 24, 0.35, 24)), poolMat);
  pool.position.y = 0.15;
  lotusGroup.add(pool);

  const marbleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.06 }));
  const lotusPlinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(13.5, 16, 2.2, 18)), marbleMat);
  lotusPlinth.position.y = 1.1;
  lotusGroup.add(lotusPlinth);

  const petalGeo = trackGeo(new THREE.ConeGeometry(4.2, 16.5, 5));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const outer = new THREE.Mesh(petalGeo, marbleMat);
    outer.position.set(Math.cos(a) * 8.2, 8.2, Math.sin(a) * 8.2);
    outer.rotation.order = 'YXZ';
    outer.rotation.y = -a;
    outer.rotation.z = 0.42;
    lotusGroup.add(outer);

    const inner = new THREE.Mesh(petalGeo, marbleMat);
    inner.scale.set(0.75, 1.18, 0.75);
    inner.position.set(Math.cos(a + 0.34) * 5.2, 10.6, Math.sin(a + 0.34) * 5.2);
    inner.rotation.order = 'YXZ';
    inner.rotation.y = -(a + 0.34);
    inner.rotation.z = 0.18;
    lotusGroup.add(inner);
  }
  group.add(lotusGroup);

  // --- 6. AKSHARDHAM TEMPLE (Yamuna Bank East — Carved Pink Sandstone PBR) ---
  const akGroup = new THREE.Group();
  akGroup.position.set(458, 0, -255);
  const akLawn = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(62, 0.14, 58)), lawnMat);
  akLawn.position.y = 0.04;
  akGroup.add(akLawn);

  let akStoneMap: THREE.Texture | null = null;
  let akStoneNormal: THREE.Texture | null = null;
  if (textures?.sandstone) {
    akStoneMap = textures.sandstone.clone();
    akStoneMap.repeat.set(4, 2);
    akStoneMap.needsUpdate = true;
    texs.push(akStoneMap);
  }
  if (textures?.sandstoneNormal) {
    akStoneNormal = textures.sandstoneNormal.clone();
    akStoneNormal.repeat.set(4, 2);
    akStoneNormal.needsUpdate = true;
    texs.push(akStoneNormal);
  }
  const akSandstone = trackMat(
    new THREE.MeshStandardMaterial({
      color: akStoneMap ? 0xffffff : 0xd6967a,
      map: akStoneMap,
      normalMap: akStoneNormal,
      normalScale: new THREE.Vector2(0.65, 0.65),
      emissive: 0x5c3624,
      emissiveIntensity: 0.22,
      roughness: 0.74,
    }),
  );
  const akTrim = trackMat(new THREE.MeshStandardMaterial({ color: 0xc28568, roughness: 0.78 }));
  const akPortalMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2a1a14, roughness: 0.92 }));
  const akGold = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.8 }));

  const akBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 4.5, 32)), akSandstone);
  akBase.position.y = 2.25;
  const akBaseCornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(37.4, 0.7, 33.4)), akTrim);
  akBaseCornice.position.y = 4.65;
  const akHall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 12, 22)), akSandstone);
  akHall.position.y = 10.5;
  const akHallCornice = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(25.6, 0.85, 23.6)), akTrim);
  akHallCornice.position.y = 16.5;
  const akHallMidBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24.9, 0.6, 22.9)), akTrim);
  akHallMidBand.position.y = 11.2;

  // Carved entrance portals on all 4 facades so the sanctum never looks like a solid box
  for (const [px, pz, rotY] of [
    [0, -11.08, 0],
    [0, 11.08, Math.PI],
    [-12.08, 0, -Math.PI / 2],
    [12.08, 0, Math.PI / 2],
  ]) {
    const portal = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 6.8, 0.5)), akPortalMat);
    portal.position.set(px, 8.2, pz);
    portal.rotation.y = rotY;
    akGroup.add(portal);
    for (const colOffset of [-3.3, 3.3]) {
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 8.2, 8)), akTrim);
      col.position.set(
        px + (rotY === 0 || rotY === Math.PI ? colOffset : 0),
        8.6,
        pz + (rotY === 0 || rotY === Math.PI ? 0 : colOffset),
      );
      akGroup.add(col);
    }
  }

  const mainDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(6.8, 18, 14)), akSandstone);
  mainDome.scale.set(1, 1.45, 1);
  mainDome.position.y = 20.5;
  const kalash = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.1, 4.5, 8)), akGold);
  kalash.position.y = 31.8;
  akGroup.add(akBase, akBaseCornice, akHall, akHallCornice, akHallMidBand, mainDome, kalash);

  for (const [dx, dz] of [
    [-9.5, -8.5],
    [9.5, -8.5],
    [-9.5, 8.5],
    [9.5, 8.5],
  ]) {
    const cornerDome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(3.5, 14, 12)), akSandstone);
    cornerDome.scale.set(1, 1.35, 1);
    cornerDome.position.set(dx, 17.5, dz);
    const fin = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.5, 2.2, 6)), akGold);
    fin.position.set(dx, 22.8, dz);
    akGroup.add(cornerDome, fin);
  }
  group.add(akGroup);

  // --- 7. IGI AIRPORT TERMINAL 3 & ATC CONTROL TOWER ---
  const apGroup = new THREE.Group();
  apGroup.position.set(-555, 0, -245);
  let apRunwayMap: THREE.Texture | null = null;
  if (textures?.asphalt) {
    apRunwayMap = textures.asphalt.clone();
    apRunwayMap.repeat.set(8, 2);
    apRunwayMap.needsUpdate = true;
    texs.push(apRunwayMap);
  }
  const runway = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(125, 0.25, 22)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: apRunwayMap ? 0x6b7280 : 0x2c2e33,
        map: apRunwayMap,
        roughness: 0.88,
      }),
    ),
  );
  runway.position.set(-20, 0.1, -34);
  apGroup.add(runway);

  let apGlassMap: THREE.Texture | null = null;
  if (textures?.mallGlass) {
    apGlassMap = textures.mallGlass.clone();
    apGlassMap.repeat.set(4, 1.4);
    apGlassMap.needsUpdate = true;
    texs.push(apGlassMap);
  }
  const termRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(58, 12, 22)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: apGlassMap ? 0xe0f2fe : 0xdbeafe,
        map: apGlassMap,
        roughness: 0.22,
        metalness: 0.55,
      }),
    ),
  );
  termRoof.position.set(10, 6, 0);
  const termCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(62, 0.9, 25)),
    steelWhiteMat,
  );
  termCap.position.set(10, 12.2, 0);
  apGroup.add(termRoof, termCap);

  // ATC Control Tower
  const atcShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.8, 3.8, 34, 12)), steelWhiteMat);
  atcShaft.position.set(-28, 17, 14);
  const atcCab = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(5.6, 3.8, 5.2, 12)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, metalness: 0.6 })),
  );
  atcCab.position.set(-28, 36.5, 14);
  const atcRadar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.5, 1.0, 0.6)), steelWhiteMat);
  atcRadar.position.set(-28, 41, 14);
  apGroup.add(atcShaft, atcCab, atcRadar);

  // Parked Jetliner on Apron
  const planeFuselage = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.2, 2.0, 26, 12)), steelWhiteMat);
  planeFuselage.rotation.z = Math.PI / 2;
  planeFuselage.position.set(-22, 3.2, -34);
  const planeWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.5, 0.5, 28)), steelWhiteMat);
  planeWing.position.set(-20, 2.8, -34);
  const planeTail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.2, 6.2, 0.5)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 })),
  );
  planeTail.position.set(-10, 6.5, -34);
  apGroup.add(planeFuselage, planeWing, planeTail);
  group.add(apGroup);

  // --- 8. INTERACTIVE HOOKAH BAITHAKS, FOOD STALLS & LANDMARK RINGS ---
  const ringGeo = trackGeo(new THREE.RingGeometry(1.4, 1.85, 24));
  ringGeo.rotateX(-Math.PI / 2);
  const emberMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf97316 }));
  const hoseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.85 }));
  const clayMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.9 }));
  const woodStallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6c4223, roughness: 0.9 }));
  const awningStripeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.82 }));
  const awningYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.82 }));

  const interactiveRings: THREE.Mesh[] = [];

  for (const spot of INTERACTIVE_SPOTS) {
    if (spot.kind === 'hookah') {
      // Render glowing interactive hookah prop at non-haweli locations (haweli already has charpai)
      if (spot.id !== 'hookah_haweli') {
        const hk = new THREE.Group();
        hk.position.set(spot.x, 0, spot.z);
        const hBase = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.24, 0.55, 10)), brassMat);
        hBase.position.y = 0.28;
        const hStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 8)), brassMat);
        hStem.position.y = 0.82;
        const hBowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.06, 0.2, 8)), clayMat);
        hBowl.position.y = 1.32;
        const ember = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.06, 8, 8)), emberMat);
        ember.position.y = 1.44;
        const hose = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.03, 6, 12, Math.PI * 1.4)), hoseMat);
        hose.position.set(0.26, 0.65, 0);
        hose.rotation.y = Math.PI / 2;
        hk.add(hBase, hStem, hBowl, ember, hose);
        group.add(hk);
      } else {
        // Add glowing charcoal ember + coiled hose onto the existing Haweli Hookah!
        const ember = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), emberMat);
        ember.position.set(-101.35, 1.15, 76);
        const hose = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.28, 0.025, 6, 12, Math.PI * 1.3)), hoseMat);
        hose.position.set(-101.1, 0.62, 76);
        group.add(ember, hose);
      }
      const ring = new THREE.Mesh(
        ringGeo,
        trackMat(new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide, transparent: true, opacity: 0.68 })),
      );
      ring.position.set(spot.x, 0.16, spot.z);
      group.add(ring);
      interactiveRings.push(ring);
    } else if (spot.kind === 'food') {
      const stall = new THREE.Group();
      stall.position.set(spot.x, 0, spot.z);
      const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 1.15, 1.5)), woodStallMat);
      counter.position.y = 0.58;
      const topAwning = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(4.0, 0.18, 2.5)),
        spot.id.length % 2 === 0 ? awningStripeMat : awningYellowMat,
      );
      topAwning.position.set(0, 2.75, 0);
      topAwning.rotation.x = 0.12;
      for (const px of [-1.6, 1.6]) {
        const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.75, 6)), woodStallMat);
        post.position.set(px, 1.37, 0.6);
        stall.add(post);
      }
      const pot = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.32, 0.28, 0.35, 10)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 })),
      );
      pot.position.set(-0.6, 1.32, 0);
      const boardTex = makeFoodBoardTexture(spot.nameEn);
      texs.push(boardTex);
      const board = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.4, 0.85, 0.12)),
        trackMat(new THREE.MeshBasicMaterial({ map: boardTex })),
      );
      board.position.set(0, 3.25, 0.9);
      stall.add(counter, topAwning, pot, board);
      group.add(stall);

      const ring = new THREE.Mesh(
        ringGeo,
        trackMat(new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })),
      );
      ring.position.set(spot.x, 0.16, spot.z + 1.8);
      group.add(ring);
      interactiveRings.push(ring);
    } else if (spot.kind !== 'daangar') {
      const ring = new THREE.Mesh(
        ringGeo,
        trackMat(new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.62 })),
      );
      ring.scale.set(1.8, 1.8, 1.8);
      ring.position.set(spot.x, 0.18, spot.z);
      group.add(ring);
      interactiveRings.push(ring);
    }
  }

  // --- 9. OUTER NCR LUSH KHETS (Sarson Mustard, Wheat & Corn Belt) ---
  const sarsonGroundMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4d5d28, roughness: 0.96 }));
  const sarsonFlowerMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.88 }));
  const wheatFieldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc29b48, roughness: 0.95 }));
  const cornFieldMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2f6b2f, roughness: 0.94 }));
  const cropPatchGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));

  for (const k of OUTER_KHETS) {
    const base = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(k.w, 0.14, k.d)),
      k.crop === 'sarson' ? sarsonGroundMat : k.crop === 'wheat' ? wheatFieldMat : cornFieldMat,
    );
    base.position.set(k.x, 0.04, k.z);
    group.add(base);

    // Striped blooming crop ridges so they look like real Indian fields from road & air!
    const ridges = Math.max(4, Math.floor(k.d / 12));
    const ridgeMat = k.crop === 'sarson' ? sarsonFlowerMat : k.crop === 'wheat' ? wheatFieldMat : cornFieldMat;
    const ridgeMesh = new THREE.InstancedMesh(cropPatchGeo, ridgeMat, ridges);
    const dummy = new THREE.Object3D();
    for (let r = 0; r < ridges; r++) {
      const rz = k.z - k.d * 0.42 + (r / Math.max(1, ridges - 1)) * (k.d * 0.84);
      dummy.position.set(k.x, k.crop === 'corn' ? 0.85 : 0.48, rz);
      dummy.scale.set(k.w * 0.92, k.crop === 'corn' ? 1.5 : 0.72, 4.2);
      dummy.updateMatrix();
      ridgeMesh.setMatrixAt(r, dummy.matrix);
    }
    ridgeMesh.instanceMatrix.needsUpdate = true;
    group.add(ridgeMesh);
  }

  // --- 10. DENSE INFILL CITY BLOCKS & TREES (InstancedMesh = ONLY 3 DRAW CALLS, Zero Crash!) ---
  const infillBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const infillMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: facadeTex ?? null,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );
  const treeTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.42, 4.2, 6));
  const treeCrownGeo = trackGeo(new THREE.IcosahedronGeometry(3.2, 1));
  const treeTrunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x543c2c, roughness: 0.95 }));
  const treeCrownMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b6931, roughness: 0.92 }));

  const infillPalette = [0xc9bba6, 0xc3a88d, 0xaec2ae, 0xd4a69b, 0xb5aba0, 0xdcd2be];
  const infillCandidates: Array<{ x: number; z: number; w: number; h: number; d: number; color: number }> = [];
  const treeCandidates: Array<{ x: number; z: number; s: number }> = [];

  const isClearForInfill = (x: number, z: number, margin: number): boolean => {
    if (isPointOnRoad(x, z, margin)) return false;
    if (isPointInYamuna(x, z) || Math.abs(x - YAMUNA_RIVER.centerX) < YAMUNA_RIVER.width * 0.5 + margin) return false;
    if (Math.hypot(x - HAWELI_SAFEHOUSE.x, z - HAWELI_SAFEHOUSE.z) < 42) return false;
    if (x > KHET_BOUNDS.minX - 18 && x < KHET_BOUNDS.maxX + 18 && z > KHET_BOUNDS.minZ - 18 && z < KHET_BOUNDS.maxZ + 18) return false;
    if (Math.hypot(x - -68, z - -108) < 55) return false; // Hauz Khas Lake
    if (Math.hypot(x - -178, z - -245) < 36) return false; // Rail Museum
    if (Math.hypot(x - 318, z - 210) < 44) return false; // Lotus Temple
    if (Math.hypot(x - 458, z - -255) < 58) return false; // Akshardham
    if (Math.hypot(x - -555, z - -245) < 88) return false; // IGI Airport T3
    for (const k of OUTER_KHETS) {
      if (Math.abs(x - k.x) < k.w * 0.5 + 8 && Math.abs(z - k.z) < k.d * 0.5 + 8) return false;
    }
    for (const b of BUILDINGS) {
      if (Math.abs(x - b.x) < b.w * 0.5 + margin + 4 && Math.abs(z - b.z) < b.d * 0.5 + margin + 4) return false;
    }
    return true;
  };

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let gx = -620; gx <= 620; gx += 46) {
    for (let gz = -620; gz <= 600; gz += 46) {
      const px = gx + (rand() - 0.5) * 18;
      const pz = gz + (rand() - 0.5) * 18;
      if (!isClearForInfill(px, pz, 11)) continue;
      if (rand() < 0.62) {
        const w = 11 + rand() * 12;
        const d = 11 + rand() * 12;
        const h = 7 + rand() * (Math.hypot(px, pz) > 420 ? 22 : 12);
        infillCandidates.push({
          x: px,
          z: pz,
          w,
          h,
          d,
          color: infillPalette[Math.floor(rand() * infillPalette.length)],
        });
      } else {
        treeCandidates.push({ x: px, z: pz, s: 0.78 + rand() * 0.65 });
      }
    }
  }

  if (infillCandidates.length > 0) {
    const infillInst = new THREE.InstancedMesh(infillBoxGeo, infillMat, infillCandidates.length);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    infillCandidates.forEach((c, idx) => {
      dummy.position.set(c.x, c.h * 0.5, c.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(c.w, c.h, c.d);
      dummy.updateMatrix();
      infillInst.setMatrixAt(idx, dummy.matrix);
      color.setHex(c.color);
      infillInst.setColorAt(idx, color);
    });
    infillInst.instanceMatrix.needsUpdate = true;
    if (infillInst.instanceColor) infillInst.instanceColor.needsUpdate = true;
    infillInst.receiveShadow = !isSoftwareGl;
    infillInst.computeBoundingSphere();
    group.add(infillInst);
  }

  if (treeCandidates.length > 0) {
    const trunkInst = new THREE.InstancedMesh(treeTrunkGeo, treeTrunkMat, treeCandidates.length);
    const crownInst = new THREE.InstancedMesh(treeCrownGeo, treeCrownMat, treeCandidates.length);
    const dummy = new THREE.Object3D();
    treeCandidates.forEach((tr, idx) => {
      dummy.position.set(tr.x, 2.1 * tr.s, tr.z);
      dummy.scale.set(tr.s, tr.s, tr.s);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);
      dummy.position.set(tr.x, 4.9 * tr.s, tr.z);
      dummy.updateMatrix();
      crownInst.setMatrixAt(idx, dummy.matrix);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    crownInst.computeBoundingSphere();
    group.add(trunkInst, crownInst);
  }

  // --- 11. ANIMATED HOOKAH SMOKE & TRAIN STEAM PARTICLE POOL ---
  const puffCount = 48;
  const puffPos = new Float32Array(puffCount * 3);
  const puffVel = new Float32Array(puffCount * 3);
  const puffLife = new Float32Array(puffCount);
  for (let i = 0; i < puffCount; i++) {
    puffPos[i * 3 + 1] = -30;
    puffLife[i] = 0;
  }
  const puffGeo = trackGeo(new THREE.BufferGeometry());
  puffGeo.setAttribute('position', new THREE.BufferAttribute(puffPos, 3));
  const smokeTex = makeSmokeTexture();
  texs.push(smokeTex);
  const puffMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xf8fafc,
      map: smokeTex,
      size: 2.2,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  const puffPoints = new THREE.Points(puffGeo, puffMat);
  puffPoints.frustumCulled = false;
  group.add(puffPoints);
  let puffCursor = 0;

  const emitPuffs = (x: number, y: number, z: number, count: number, spread: number, rise: number) => {
    for (let i = 0; i < count; i++) {
      const idx = puffCursor;
      puffPos[idx * 3] = x + (Math.random() - 0.5) * spread;
      puffPos[idx * 3 + 1] = y + Math.random() * 0.4;
      puffPos[idx * 3 + 2] = z + (Math.random() - 0.5) * spread;
      puffVel[idx * 3] = (Math.random() - 0.5) * 0.9;
      puffVel[idx * 3 + 1] = rise + Math.random() * 1.4;
      puffVel[idx * 3 + 2] = (Math.random() - 0.5) * 0.9;
      puffLife[idx] = 2.1 + Math.random() * 0.9;
      puffCursor = (puffCursor + 1) % puffCount;
    }
  };

  const update = (dt: number, elapsed: number) => {
    // Rotate airport radar & bob Yamuna wooden boat
    atcRadar.rotation.y += dt * 1.1;
    boatGroup.position.y = 0.14 + Math.sin(elapsed * 1.6) * 0.08;
    boatGroup.rotation.z = Math.sin(elapsed * 1.2) * 0.03;

    // Gentle pulse on interactive rings
    const pulse = 1 + Math.sin(elapsed * 3.8) * 0.08;
    for (const r of interactiveRings) {
      r.scale.set(pulse, pulse, pulse);
    }

    // Subtle idle wisp from Haweli hookah (kept compact so GPU buffer sleeps when idle)
    if (Math.random() < dt * 1.4) {
      emitPuffs(-101.35, 1.2, 76, 1, 0.15, 0.75);
    }

    // Update smoke/steam particle pool (skip GPU upload completely when pool is empty)
    let anyActive = false;
    for (let i = 0; i < puffCount; i++) {
      if (puffLife[i] > 0) {
        puffLife[i] -= dt;
        puffPos[i * 3] += puffVel[i * 3] * dt;
        puffPos[i * 3 + 1] += puffVel[i * 3 + 1] * dt;
        puffPos[i * 3 + 2] += puffVel[i * 3 + 2] * dt;
        anyActive = true;
      } else if (puffPos[i * 3 + 1] !== -30) {
        puffPos[i * 3 + 1] = -30;
        anyActive = true;
      }
    }
    if (anyActive) {
      (puffGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
  };

  return {
    group,
    update,
    triggerHookahSmoke: (x: number, y: number, z: number) => emitPuffs(x, y, z, 14, 0.65, 1.4),
    triggerTrainSteam: () => emitPuffs(-180.9, 5.1, -245, 22, 1.1, 3.2),
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      texs.forEach((t) => t.dispose());
    },
  };
}
