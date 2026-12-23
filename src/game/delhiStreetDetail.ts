import * as THREE from 'three';
import { createSignboardTexture, WorldTextures } from './textures';

export const PETROL_STATION_POS = { x: 25, z: 38.5 };
export const PAAN_KIOSK_POS = { x: 11.2, z: 40.5 };

export interface BuiltDelhiStreetDetail {
  root: THREE.Group;
  dispose: () => void;
}

/**
 * Modular original South Delhi street infrastructure (KitBash3D-inspired architectural density,
 * zero proprietary copying). Uses shared geometries/materials and InstancedMesh to stay within
 * a GTX 1650 laptop GPU budget.
 */
export function buildDelhiStreetDetail(
  textures: WorldTextures,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): BuiltDelhiStreetDetail {
  const root = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];

  const concreteMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    color: 0x8b8680,
    roughness: 0.9,
  });
  const pillarSteelMat = new THREE.MeshStandardMaterial({
    color: 0x3b4450,
    roughness: 0.45,
    metalness: 0.65,
  });
  const orangeBrandMat = new THREE.MeshStandardMaterial({
    color: 0xc85d1a,
    roughness: 0.48,
    metalness: 0.15,
  });
  const blueBrandMat = new THREE.MeshStandardMaterial({
    color: 0x163f6b,
    roughness: 0.46,
    metalness: 0.18,
  });
  const canopyWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xd9d6d0,
    roughness: 0.58,
  });
  const ledStripMat = new THREE.MeshStandardMaterial({
    color: 0xfff8e7,
    emissive: 0xffe6b3,
    emissiveIntensity: 1.15,
  });
  const yellowCurbMat = new THREE.MeshStandardMaterial({
    color: 0xc99a1e,
    roughness: 0.72,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x26292e,
    roughness: 0.55,
    metalness: 0.5,
  });
  const redCylinderMat = new THREE.MeshStandardMaterial({
    color: 0xa12622,
    roughness: 0.52,
    metalness: 0.3,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3e26,
    roughness: 0.86,
  });
  const tarpBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1d5f8f,
    roughness: 0.82,
  });
  const brassKettleMat = new THREE.MeshStandardMaterial({
    color: 0xb8c0c8,
    roughness: 0.3,
    metalness: 0.82,
  });
  const balconySlabMat = new THREE.MeshStandardMaterial({
    color: 0x8f8880,
    roughness: 0.88,
  });
  const acBoxMat = new THREE.MeshStandardMaterial({
    color: 0xb7b9bc,
    roughness: 0.65,
    metalness: 0.2,
  });
  const snackJarMats = [0xc94a38, 0xd49a24, 0x2f8a57, 0x2e6ba8].map(
    (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.45 }),
  );
  mats.push(
    concreteMat,
    pillarSteelMat,
    orangeBrandMat,
    blueBrandMat,
    canopyWhiteMat,
    ledStripMat,
    yellowCurbMat,
    darkMetalMat,
    redCylinderMat,
    woodMat,
    tarpBlueMat,
    brassKettleMat,
    balconySlabMat,
    acBoxMat,
    ...snackJarMats,
  );

  // ---------------------------------------------------------------------------
  // 1. INDIAN PETROL STATION — "BHARAT FUEL" (x=25, z=38.5, clear corner lot)
  // ---------------------------------------------------------------------------
  const fuelGrp = new THREE.Group();
  fuelGrp.position.set(PETROL_STATION_POS.x, 0, PETROL_STATION_POS.z);

  const apronGeo = new THREE.BoxGeometry(17.5, 0.14, 10.6);
  const apron = new THREE.Mesh(apronGeo, concreteMat);
  apron.position.y = 0.03;
  apron.receiveShadow = !isSoftwareGl;
  fuelGrp.add(apron);

  // Safety yellow perimeter curb stripes along front (Outer Ring side) & west side
  const frontCurbGeo = new THREE.BoxGeometry(17.5, 0.18, 0.32);
  const frontCurb = new THREE.Mesh(frontCurbGeo, yellowCurbMat);
  frontCurb.position.set(0, 0.08, -5.2);
  const backCurb = new THREE.Mesh(frontCurbGeo, yellowCurbMat);
  backCurb.position.set(0, 0.08, 5.2);
  fuelGrp.add(frontCurb, backCurb);

  // Steel Canopy Columns (4)
  const colGeo = new THREE.CylinderGeometry(0.24, 0.28, 4.9, 10);
  const colPositions: Array<[number, number]> = [
    [-5.2, -2.5],
    [5.2, -2.5],
    [-5.2, 2.5],
    [5.2, 2.5],
  ];
  for (const [cx, cz] of colPositions) {
    const col = new THREE.Mesh(colGeo, pillarSteelMat);
    col.position.set(cx, 2.45, cz);
    col.castShadow = !isSoftwareGl;
    fuelGrp.add(col);
  }

  // Canopy Fascia (White soffit + Saffron Orange & Deep Blue brand bands)
  const canopyBaseGeo = new THREE.BoxGeometry(14.8, 0.55, 8.2);
  const canopyBase = new THREE.Mesh(canopyBaseGeo, canopyWhiteMat);
  canopyBase.position.y = 5.1;
  canopyBase.castShadow = !isSoftwareGl;
  const bandOrangeGeo = new THREE.BoxGeometry(14.95, 0.42, 8.35);
  const bandOrange = new THREE.Mesh(bandOrangeGeo, orangeBrandMat);
  bandOrange.position.y = 5.55;
  const bandBlueGeo = new THREE.BoxGeometry(14.98, 0.32, 8.38);
  const bandBlue = new THREE.Mesh(bandBlueGeo, blueBrandMat);
  bandBlue.position.y = 5.92;
  fuelGrp.add(canopyBase, bandOrange, bandBlue);

  // Under-canopy recessed LED strip lights
  const ledGeo = new THREE.BoxGeometry(10.8, 0.08, 0.38);
  for (const lz of [-2.0, 2.0]) {
    const led = new THREE.Mesh(ledGeo, ledStripMat);
    led.position.set(0, 4.8, lz);
    fuelGrp.add(led);
  }

  // Dual-Nozzle Fuel Dispenser Islands (2 islands)
  const islandGeo = new THREE.BoxGeometry(4.2, 0.24, 1.35);
  const pumpGeo = new THREE.BoxGeometry(0.86, 1.85, 0.62);
  const pumpHeadGeo = new THREE.BoxGeometry(0.9, 0.36, 0.66);
  const hoseGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.15, 6);
  const screenGeo = new THREE.PlaneGeometry(0.62, 0.34);
  const nozzleGeo = new THREE.BoxGeometry(0.14, 0.32, 0.14);
  const meterScreenMat = new THREE.MeshBasicMaterial({ color: 0x101820 });
  const meterGlowMat = new THREE.MeshBasicMaterial({ color: 0x86efac });
  mats.push(meterScreenMat, meterGlowMat);
  geos.push(screenGeo, nozzleGeo);
  for (const iz of [-2.5, 2.5]) {
    const island = new THREE.Mesh(islandGeo, yellowCurbMat);
    island.position.set(0, 0.14, iz);
    fuelGrp.add(island);
    for (const px of [-1.25, 1.25]) {
      const pump = new THREE.Mesh(pumpGeo, blueBrandMat);
      pump.position.set(px, 1.12, iz);
      const head = new THREE.Mesh(pumpHeadGeo, orangeBrandMat);
      head.position.set(px, 2.05, iz);
      const hose = new THREE.Mesh(hoseGeo, darkMetalMat);
      hose.position.set(px + 0.48, 1.25, iz);
      hose.rotation.z = 0.22;
      const nozzle = new THREE.Mesh(nozzleGeo, darkMetalMat);
      nozzle.position.set(px + 0.44, 1.35, iz);
      const screenN = new THREE.Mesh(screenGeo, meterScreenMat);
      screenN.rotation.y = Math.PI;
      screenN.position.set(px, 1.48, iz - 0.32);
      const glowN = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.12), meterGlowMat);
      glowN.rotation.y = Math.PI;
      glowN.position.set(px, 1.52, iz - 0.325);
      const screenS = new THREE.Mesh(screenGeo, meterScreenMat);
      screenS.position.set(px, 1.48, iz + 0.32);
      const glowS = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.12), meterGlowMat);
      glowS.position.set(px, 1.52, iz + 0.325);
      geos.push(glowN.geometry, glowS.geometry);
      fuelGrp.add(pump, head, hose, nozzle, screenN, glowN, screenS, glowS);
    }
  }

  // Illuminated Canopy Brand Signboard (front & side)
  const fuelSignTex = createSignboardTexture('BHARAT FUEL · PETROL / CNG [E]', '#163f6b', '#fbbf24', maxAnisotropy);
  const fuelSignMat = new THREE.MeshBasicMaterial({ map: fuelSignTex });
  const fuelSignGeo = new THREE.PlaneGeometry(7.8, 0.85);
  const fsNorth = new THREE.Mesh(fuelSignGeo, fuelSignMat);
  fsNorth.rotation.y = Math.PI;
  fsNorth.position.set(0, 5.65, -4.22);
  const fsWest = new THREE.Mesh(fuelSignGeo, fuelSignMat);
  fsWest.rotation.y = -Math.PI / 2;
  fsWest.position.set(-7.52, 5.65, 0);
  fuelGrp.add(fsNorth, fsWest);

  // Price Totem Pole on West Entrance Corner
  const totemBodyGeo = new THREE.BoxGeometry(1.5, 4.1, 0.48);
  const totemBody = new THREE.Mesh(totemBodyGeo, blueBrandMat);
  totemBody.position.set(-7.8, 2.05, -4.2);
  const totemTex = createSignboardTexture('PETROL 94.72 · DIESEL 87.62', '#0f172a', '#fde047', maxAnisotropy);
  const totemMat = new THREE.MeshBasicMaterial({ map: totemTex });
  const totemFace = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.85), totemMat);
  totemFace.rotation.y = Math.PI;
  totemFace.position.set(-7.8, 3.25, -4.46);
  const totemFaceF = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.85), totemMat);
  totemFaceF.position.set(-7.8, 3.25, -3.94);
  fuelGrp.add(totemBody, totemFace, totemFaceF);

  // Instanced safety bollards protecting the islands & perimeter (1 draw call!)
  const bollardGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.85, 8);
  const bollardCoords: Array<[number, number]> = [
    [-2.15, -2.5], [2.15, -2.5], [-2.15, 2.5], [2.15, 2.5],
    [-8.2, -2.2], [-8.2, 2.2], [8.2, -2.2], [8.2, 2.2],
  ];
  const bollardInst = new THREE.InstancedMesh(bollardGeo, yellowCurbMat, bollardCoords.length);
  const dummy = new THREE.Object3D();
  bollardCoords.forEach(([bx, bz], i) => {
    dummy.position.set(bx, 0.44, bz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    bollardInst.setMatrixAt(i, dummy.matrix);
  });
  bollardInst.computeBoundingSphere();
  fuelGrp.add(bollardInst);

  // Ground refuel interaction ring
  const fuelRingGeo = new THREE.RingGeometry(1.9, 2.25, 28);
  fuelRingGeo.rotateX(-Math.PI / 2);
  const fuelRingMat = new THREE.MeshBasicMaterial({
    color: 0xf97316,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.78,
  });
  const fuelRing = new THREE.Mesh(fuelRingGeo, fuelRingMat);
  fuelRing.position.set(0, 0.12, 0);
  fuelGrp.add(fuelRing);

  root.add(fuelGrp);
  geos.push(
    apronGeo,
    frontCurbGeo,
    colGeo,
    canopyBaseGeo,
    bandOrangeGeo,
    bandBlueGeo,
    ledGeo,
    islandGeo,
    pumpGeo,
    pumpHeadGeo,
    hoseGeo,
    fuelSignGeo,
    totemBodyGeo,
    bollardGeo,
    fuelRingGeo,
  );
  mats.push(fuelSignMat, totemMat, fuelRingMat);
  texs.push(fuelSignTex, totemTex);

  // ---------------------------------------------------------------------------
  // 2. DELHI ROADSIDE PAAN & CHAI KIOSK (x=11.2, z=40.5)
  // ---------------------------------------------------------------------------
  const paanGrp = new THREE.Group();
  paanGrp.position.set(PAAN_KIOSK_POS.x, 0, PAAN_KIOSK_POS.z);

  const kioskBaseGeo = new THREE.BoxGeometry(2.6, 2.35, 1.9);
  const kioskBase = new THREE.Mesh(kioskBaseGeo, woodMat);
  kioskBase.position.y = 1.18;
  kioskBase.castShadow = !isSoftwareGl;

  const counterGeo = new THREE.BoxGeometry(2.75, 0.14, 0.65);
  const counter = new THREE.Mesh(counterGeo, canopyWhiteMat);
  counter.position.set(0, 1.05, -1.08);

  const tarpGeo = new THREE.BoxGeometry(3.3, 0.08, 2.9);
  const tarp = new THREE.Mesh(tarpGeo, tarpBlueMat);
  tarp.position.set(0, 2.55, -0.45);
  tarp.rotation.x = -0.18;

  // Red LPG cylinder + steel chai kettle + colorful glass snack jars
  const cylGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.62, 10);
  const cyl = new THREE.Mesh(cylGeo, redCylinderMat);
  cyl.position.set(1.52, 0.31, -0.55);

  const kettleGeo = new THREE.CylinderGeometry(0.12, 0.15, 0.28, 10);
  const kettle = new THREE.Mesh(kettleGeo, brassKettleMat);
  kettle.position.set(0.72, 1.26, -1.06);

  const jarGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.22, 8);
  snackJarMats.forEach((jm, idx) => {
    const jar = new THREE.Mesh(jarGeo, jm);
    jar.position.set(-0.95 + idx * 0.34, 1.24, -1.06);
    paanGrp.add(jar);
  });

  // Two plastic roadside stools
  const stoolGeo = new THREE.CylinderGeometry(0.22, 0.25, 0.45, 8);
  for (const sx of [-0.65, 0.65]) {
    const stool = new THREE.Mesh(stoolGeo, orangeBrandMat);
    stool.position.set(sx, 0.23, -1.85);
    paanGrp.add(stool);
  }

  const paanSignTex = createSignboardTexture('GUPTA PAAN & CHAI · [E]', '#7c2d12', '#fde047', maxAnisotropy);
  const paanSignMat = new THREE.MeshBasicMaterial({ map: paanSignTex });
  const paanSign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.48), paanSignMat);
  paanSign.rotation.y = Math.PI;
  paanSign.position.set(0, 2.15, -0.97);
  paanGrp.add(kioskBase, counter, tarp, cyl, kettle, paanSign);

  root.add(paanGrp);
  geos.push(kioskBaseGeo, counterGeo, tarpGeo, cylGeo, kettleGeo, jarGeo, stoolGeo);
  mats.push(paanSignMat);
  texs.push(paanSignTex);

  // ---------------------------------------------------------------------------
  // 3. ARCHITECTURAL BALCONIES, RAILINGS & AC CONDENSERS (HKV Street Facades!)
  //    Single InstancedMesh per part = just 3 draw calls total for 4 buildings!
  // ---------------------------------------------------------------------------
  const balcSpecs: Array<{ x: number; y: number; z: number; rotY: number }> = [
    // East-facing facades (x=-14, cafes hk_cafe_1 & hk_cafe_3)
    { x: -13.3, y: 4.5, z: -41, rotY: Math.PI / 2 },
    { x: -13.3, y: 4.5, z: -31, rotY: Math.PI / 2 },
    { x: -13.3, y: 8.2, z: -36, rotY: Math.PI / 2 },
    { x: -13.3, y: 4.5, z: -12, rotY: Math.PI / 2 },
    { x: -13.3, y: 7.8, z: -4, rotY: Math.PI / 2 },
    // West-facing facades (x=14, cafes hk_cafe_2 & hk_cafe_4)
    { x: 13.3, y: 4.6, z: -41, rotY: -Math.PI / 2 },
    { x: 13.3, y: 4.6, z: -31, rotY: -Math.PI / 2 },
    { x: 13.3, y: 8.4, z: -36, rotY: -Math.PI / 2 },
    { x: 13.3, y: 4.6, z: -12.5, rotY: -Math.PI / 2 },
    { x: 13.3, y: 8.2, z: -8, rotY: -Math.PI / 2 },
  ];

  const balcSlabGeo = new THREE.BoxGeometry(4.2, 0.24, 1.4);
  const balcRailGeo = new THREE.BoxGeometry(4.2, 0.92, 0.08);
  const acUnitGeo = new THREE.BoxGeometry(0.92, 0.62, 0.44);

  const slabInst = new THREE.InstancedMesh(balcSlabGeo, balconySlabMat, balcSpecs.length);
  const railInst = new THREE.InstancedMesh(balcRailGeo, darkMetalMat, balcSpecs.length);
  const acInst = new THREE.InstancedMesh(acUnitGeo, acBoxMat, balcSpecs.length);

  balcSpecs.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.rotation.set(0, b.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    slabInst.setMatrixAt(i, dummy.matrix);

    const nx = Math.sin(b.rotY) * 0.64;
    const nz = Math.cos(b.rotY) * 0.64;
    dummy.position.set(b.x + nx, b.y + 0.56, b.z + nz);
    dummy.updateMatrix();
    railInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(b.x - nx * 0.35, b.y + 1.95, b.z + (i % 2 === 0 ? 1.55 : -1.55));
    dummy.updateMatrix();
    acInst.setMatrixAt(i, dummy.matrix);
  });
  slabInst.computeBoundingSphere();
  railInst.computeBoundingSphere();
  acInst.computeBoundingSphere();
  root.add(slabInst, railInst, acInst);

  geos.push(balcSlabGeo, balcRailGeo, acUnitGeo);

  return {
    root,
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const t of texs) t.dispose();
    },
  };
}
