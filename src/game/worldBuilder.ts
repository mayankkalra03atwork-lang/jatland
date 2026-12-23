import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { KHET_BOUNDS } from './farming';
import { instantiateAnimatedAnimalGlb, instantiateStaticPropGlb } from './glbLoader';
import { FarmPlotState, WeatherType } from './types';
import { WorldTextures, createSignboardTexture } from './textures';
import { buildNcrLandmarksAndInfill } from './ncrLandmarksBuilder';
import { getGroundHeightAt } from './worldFeatures';
import { BUILDINGS, INTERSECTIONS, ROADS, isPointOnRoad } from './worldLayout';

export interface SignalLightUnit {
  x: number;
  z: number;
  nsRed: THREE.MeshStandardMaterial;
  nsGreen: THREE.MeshStandardMaterial;
  ewRed: THREE.MeshStandardMaterial;
  ewGreen: THREE.MeshStandardMaterial;
}

export interface BuiltWorld {
  root: THREE.Group;
  raycastObstacles: THREE.Object3D[];
  sky: Sky;
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  roadMaterial: THREE.MeshStandardMaterial;
  lampBulbMat: THREE.MeshStandardMaterial;
  metroTrainGroup: THREE.Group;
  signalUnits: SignalLightUnit[];
  missionBeacon: THREE.Group;
  missionRing: THREE.Mesh;
  gpsLine: THREE.Line;
  rainPoints: THREE.Points;
  rainVelocities: Float32Array;
  starPoints: THREE.Points;
  headlightPool: THREE.Mesh;
  updateEnvironment: (
    timeOfDay: number,
    weather: WeatherType,
    playerX: number,
    playerZ: number,
    dt: number,
    elapsed: number,
  ) => void;
  updateVehicleEffects: (
    inVehicle: boolean,
    vx: number,
    vz: number,
    heading: number,
    speed: number,
    isNightOrRain: boolean,
    isRain: boolean,
    dt: number,
  ) => void;
  updateMissionVisuals: (
    targetX: number | null,
    targetZ: number | null,
    gpsPath: Array<{ x: number; z: number }>,
    elapsed: number,
  ) => void;
  syncFarmVisuals: (plots: FarmPlotState[]) => void;
  updateWorldAnimations: (dt: number) => void;
  triggerHookahSmoke: (x: number, y: number, z: number) => void;
  triggerTrainSteam: () => void;
  getSignalStateAt: (x: number, z: number, elapsed: number) => 'ns_green' | 'ew_green';
  dispose: () => void;
}

export function buildSouthDelhiWorld(
  scene: THREE.Scene,
  textures: WorldTextures,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): BuiltWorld {
  const root = new THREE.Group();
  scene.add(root);

  const raycastObstacles: THREE.Object3D[] = [];
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTexs: THREE.Texture[] = [];

  // 1. Physical Rayleigh/Mie Atmospheric Sky (crisp sky blue zenith tapering to golden horizon)
  const sky = new Sky();
  sky.scale.setScalar(4500);
  sky.visible = true;
  sky.material.uniforms['turbidity'].value = 2.2;
  sky.material.uniforms['rayleigh'].value = 0.65;
  sky.material.uniforms['mieCoefficient'].value = 0.0028;
  sky.material.uniforms['mieDirectionalG'].value = 0.78;
  scene.add(sky);

  // Crisp golden-blue horizon haze (foreground stays tack-sharp; skyline blends naturally)
  scene.fog = new THREE.Fog(0xbfd0e2, 280, 980);
  scene.background = new THREE.Color(0x7ca7d9);

  // 2. Warm Golden Sunlight Key + Cool Azure Sky Hemisphere Fill
  const hemiLight = new THREE.HemisphereLight(0x90c4f8, 0x5c4f41, 0.58);
  hemiLight.position.set(0, 80, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff2d6, 2.85);
  sunLight.position.set(-120, 105, -95);
  if (!isSoftwareGl) {
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    const d = 54;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.camera.near = 14;
    sunLight.shadow.camera.far = 260;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.025;
    sunLight.shadow.radius = 2.0;
  }
  scene.add(sunLight);
  scene.add(sunLight.target);

  // Dynamic Local Nightlife & Headlight PointLights (active at night/rain only)
  const hkvLightA = new THREE.PointLight(0xff9f43, 0, 52, 1.6);
  hkvLightA.position.set(-6, 9, -30);
  const hkvLightB = new THREE.PointLight(0xf43f5e, 0, 48, 1.6);
  hkvLightB.position.set(8, 9, -10);
  const qutubLight = new THREE.PointLight(0xfbbf24, 0, 80, 1.5);
  qutubLight.position.set(-235, 16, 224);
  const playerAreaLight = new THREE.PointLight(0xfff3d1, 0, 38, 1.7);
  playerAreaLight.position.set(0, 3.2, 14);
  root.add(hkvLightA, hkvLightB, qutubLight, playerAreaLight);

  // 3. Extended Ground Plane (Warm Sun-Baked Delhi NCR Earth & Scrub Turf)
  const groundGeo = new THREE.PlaneGeometry(2400, 2400);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.grassGround,
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0.0,
  });
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.receiveShadow = !isSoftwareGl;
  groundMesh.position.y = -0.02;
  root.add(groundMesh);
  disposableGeos.push(groundGeo);
  disposableMats.push(groundMat);

  // 3B. 360-Degree Distant Delhi NCR Horizon Skyline Ring (Gurgaon / Noida / Ghaziabad / Faridabad)
  const skylineCount = 84;
  const skyTowerGeo = new THREE.BoxGeometry(1, 1, 1);
  const skyTowerMat = new THREE.MeshStandardMaterial({
    color: 0xb3a390,
    emissive: 0xffffff,
    emissiveMap: textures.skylineEmissive,
    emissiveIntensity: 0.0,
    roughness: 0.85,
    metalness: 0.08,
  });
  const skylineInst = new THREE.InstancedMesh(skyTowerGeo, skyTowerMat, skylineCount);
  const skyCapInst = new THREE.InstancedMesh(skyTowerGeo, skyTowerMat, skylineCount);
  const skyDummy = new THREE.Object3D();
  for (let i = 0; i < skylineCount; i++) {
    const angle = (i / skylineCount) * Math.PI * 2 + (i % 3) * 0.02;
    const rad = 760 + (i % 5) * 32;
    const w = 18 + (i % 4) * 8;
    const d = 18 + ((i * 3) % 4) * 7;
    const h = 28 + ((i * 19) % 46);
    const sx = Math.cos(angle) * rad;
    const sz = Math.sin(angle) * rad;
    skyDummy.position.set(sx, h * 0.5, sz);
    skyDummy.rotation.set(0, -angle, 0);
    skyDummy.scale.set(w, h, d);
    skyDummy.updateMatrix();
    skylineInst.setMatrixAt(i, skyDummy.matrix);

    const capH = 6 + (i % 4) * 4;
    skyDummy.position.set(sx, h + capH * 0.5, sz);
    skyDummy.scale.set(w * 0.62, capH, d * 0.62);
    skyDummy.updateMatrix();
    skyCapInst.setMatrixAt(i, skyDummy.matrix);
  }
  skylineInst.computeBoundingSphere();
  skyCapInst.computeBoundingSphere();
  root.add(skylineInst, skyCapInst);
  disposableGeos.push(skyTowerGeo);
  disposableMats.push(skyTowerMat);

  // Hauz Khas Lake (Animated Rippling Water Basin overlooking Fort)
  const lakeGroup = new THREE.Group();
  lakeGroup.position.set(-68, 0.04, -108);
  const lakeGeo = new THREE.PlaneGeometry(76, 48, 24, 16);
  lakeGeo.rotateX(-Math.PI / 2);
  const lakeUniforms = { uTime: { value: 0 } };
  const lakeMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e3d4f,
    roughness: 0.1,
    metalness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  });
  lakeMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = lakeUniforms.uTime;
    shader.vertexShader = `uniform float uTime;\n` + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      transformed.y += sin(position.x * 0.45 + uTime * 1.9) * 0.045 + cos(position.z * 0.55 - uTime * 1.5) * 0.04;
      `,
    );
  };
  const lakeMesh = new THREE.Mesh(lakeGeo, lakeMat);
  lakeGroup.add(lakeMesh);

  const sandstoneMat = new THREE.MeshStandardMaterial({
    map: textures.sandstone,
    normalMap: textures.sandstoneNormal,
    normalScale: new THREE.Vector2(0.85, 0.85),
    color: 0xffffff,
    roughness: 0.85,
  });
  const ghatRim = new THREE.Mesh(new THREE.BoxGeometry(80, 0.72, 52), sandstoneMat);
  ghatRim.position.y = -0.32;
  lakeGroup.add(ghatRim);
  root.add(lakeGroup);
  disposableGeos.push(lakeGeo);
  disposableMats.push(lakeMat, sandstoneMat);

  // 4. Connected Road Network (Asphalt Highways + Cobblestone Village Lanes + Curbs)
  const roadMaterial = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    normalMap: textures.asphaltNormal,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughnessMap: null,
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.02,
  });
  const cobbleMaterial = new THREE.MeshStandardMaterial({
    map: textures.cobblestone,
    normalMap: textures.cobblestoneNormal,
    normalScale: new THREE.Vector2(0.22, 0.22),
    color: 0xffffff,
    roughness: 0.9,
    metalness: 0.02,
  });
  let lastRainState = false;
  const footpathMat = new THREE.MeshStandardMaterial({
    map: textures.footpath,
    color: 0xffffff,
    roughness: 0.88,
  });
  const laneWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xe8e2d5,
    transparent: true,
    opacity: 0.82,
    roughness: 0.9,
  });
  const laneYellowMat = new THREE.MeshStandardMaterial({
    color: 0xe3ad2f,
    transparent: true,
    opacity: 0.88,
    roughness: 0.86,
  });
  const dividerMat = new THREE.MeshStandardMaterial({
    color: 0x766958,
    roughness: 0.9,
  });
  disposableMats.push(
    roadMaterial,
    cobbleMaterial,
    footpathMat,
    laneWhiteMat,
    laneYellowMat,
    dividerMat,
  );

  const scalePlaneUvs = (geo: THREE.PlaneGeometry, uScale: number, vScale: number) => {
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * uScale, uv.getY(i) * vScale);
    }
    uv.needsUpdate = true;
  };

  for (const r of ROADS) {
    const isHorizontal = Math.abs(r.x2 - r.x1) >= Math.abs(r.z2 - r.z1);
    const length = isHorizontal ? Math.abs(r.x2 - r.x1) + r.width : Math.abs(r.z2 - r.z1) + r.width;
    const cx = (r.x1 + r.x2) * 0.5;
    const cz = (r.z1 + r.z2) * 0.5;
    const isCobble =
      r.id === 'hk_village_main' || r.id === 'mehrauli_bazaar' || r.id === 'od_chandni_chowk';

    // Raised footpath base beneath road corridor
    const fpGeo = new THREE.BoxGeometry(
      isHorizontal ? length + 6.4 : r.width + 6.4,
      0.18,
      isHorizontal ? r.width + 6.4 : length + 6.4,
    );
    const fpMesh = new THREE.Mesh(fpGeo, footpathMat);
    fpMesh.position.set(cx, 0.02, cz);
    fpMesh.receiveShadow = !isSoftwareGl;
    root.add(fpMesh);
    disposableGeos.push(fpGeo);

    // Road asphalt or cobblestone slab with tiled UVs
    const rW = isHorizontal ? length : r.width;
    const rD = isHorizontal ? r.width : length;
    const rGeo = new THREE.PlaneGeometry(rW, rD);
    scalePlaneUvs(rGeo, rW / (isCobble ? 8.5 : 15), rD / (isCobble ? 8.5 : 15));
    rGeo.rotateX(-Math.PI / 2);
    const rMesh = new THREE.Mesh(rGeo, isCobble ? cobbleMaterial : roadMaterial);
    rMesh.position.set(cx, 0.115, cz);
    rMesh.receiveShadow = !isSoftwareGl;
    root.add(rMesh);
    disposableGeos.push(rGeo);

    if (r.hasDivider) {
      const startCoord = isHorizontal ? Math.min(r.x1, r.x2) : Math.min(r.z1, r.z2);
      const endCoord = isHorizontal ? Math.max(r.x1, r.x2) : Math.max(r.z1, r.z2);
      const crossPositions: number[] = [];
      for (const other of ROADS) {
        if (other.id === r.id) continue;
        const otherH = Math.abs(other.x2 - other.x1) >= Math.abs(other.z2 - other.z1);
        if (otherH === isHorizontal) continue;
        const crossCoord = isHorizontal ? other.x1 : other.z1;
        const otherMin = isHorizontal ? Math.min(other.z1, other.z2) : Math.min(other.x1, other.x2);
        const otherMax = isHorizontal ? Math.max(other.z1, other.z2) : Math.max(other.x1, other.x2);
        const selfCoord = isHorizontal ? r.z1 : r.x1;
        if (selfCoord >= otherMin - 10 && selfCoord <= otherMax + 10) {
          crossPositions.push(crossCoord);
        }
      }
      crossPositions.sort((a, b) => a - b);

      let cursor = startCoord + 12;
      const cuts = [...crossPositions, endCoord + 4];
      for (const cut of cuts) {
        const segEnd = Math.min(endCoord - 12, cut - 14);
        const segLen = segEnd - cursor;
        if (segLen > 8) {
          const mid = (cursor + segEnd) * 0.5;
          const divGeo = new THREE.BoxGeometry(
            isHorizontal ? segLen : 0.78,
            0.34,
            isHorizontal ? 0.78 : segLen,
          );
          const divMesh = new THREE.Mesh(divGeo, dividerMat);
          divMesh.position.set(isHorizontal ? mid : cx, 0.27, isHorizontal ? cz : mid);
          divMesh.castShadow = false;
          root.add(divMesh);
          disposableGeos.push(divGeo);
        }
        cursor = Math.max(cursor, cut + 14);
      }
    } else if (!isCobble) {
      const lineGeo = new THREE.PlaneGeometry(
        isHorizontal ? length - 10 : 0.22,
        isHorizontal ? 0.22 : length - 10,
      );
      lineGeo.rotateX(-Math.PI / 2);
      const lineMesh = new THREE.Mesh(lineGeo, laneYellowMat);
      lineMesh.position.set(cx, 0.125, cz);
      root.add(lineMesh);
      disposableGeos.push(lineGeo);
    }

    if (!isCobble) {
      for (const side of [-1, 1]) {
        const edgeGeo = new THREE.PlaneGeometry(
          isHorizontal ? length - 4 : 0.16,
          isHorizontal ? 0.16 : length - 4,
        );
        edgeGeo.rotateX(-Math.PI / 2);
        const edgeMesh = new THREE.Mesh(edgeGeo, laneWhiteMat);
        const offset = side * (r.width * 0.46);
        edgeMesh.position.set(
          isHorizontal ? cx : cx + offset,
          0.125,
          isHorizontal ? cz + offset : cz,
        );
        root.add(edgeMesh);
        disposableGeos.push(edgeGeo);
      }
    }
  }

  // 5. Buildings, Illuminated Windows, Rooftop Nightlife Lounges & Iconic Monuments
  const parapetMat = new THREE.MeshStandardMaterial({ color: 0x6b6052, roughness: 0.88 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x262624, roughness: 0.62 });
  const dynamicBuildingEmissiveMats: THREE.MeshStandardMaterial[] = [];
  const nightAccentMats: Array<{ mat: THREE.MeshStandardMaterial; nightIntensity: number }> = [];

  const mallGlassMat = new THREE.MeshPhysicalMaterial({
    map: textures.mallGlass,
    emissive: 0xffffff,
    emissiveMap: textures.mallEmissive,
    emissiveIntensity: 0.0,
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.52,
    clearcoat: 0.92,
  });
  dynamicBuildingEmissiveMats.push(mallGlassMat);
  // Reusable shared Delhi urban materials (prevents duplicating GPU materials across buildings)
  const sharedRailMat = new THREE.MeshStandardMaterial({ color: 0x3f3c37, roughness: 0.72, metalness: 0.5 });
  const sharedShutterMat = new THREE.MeshStandardMaterial({ color: 0x5c6066, roughness: 0.65, metalness: 0.55 });
  const sharedSintexTankMat = new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.52, metalness: 0.12 });
  const sharedDishMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.42, metalness: 0.45 });
  const sharedClothMats = [0xfacc15, 0xf472b6, 0x38bdf8, 0xf8fafc, 0xfb923c].map(
    (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.92 }),
  );
  const sharedPergolaMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.7 });
  const sharedUmbMat = new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.72 });
  const sharedTankAGeo = new THREE.CylinderGeometry(0.95, 0.95, 1.75, 10);
  const sharedTankBGeo = new THREE.CylinderGeometry(0.72, 0.72, 1.35, 10);
  const sharedAcUnitGeo = new THREE.BoxGeometry(1.5, 0.9, 1.1);
  const sharedDishGeo = new THREE.CylinderGeometry(0.55, 0.12, 0.25, 10);
  disposableGeos.push(sharedTankAGeo, sharedTankBGeo, sharedAcUnitGeo, sharedDishGeo);
  disposableMats.push(
    parapetMat,
    tankMat,
    mallGlassMat,
    sharedRailMat,
    sharedShutterMat,
    sharedSintexTankMat,
    sharedDishMat,
    sharedPergolaMat,
    sharedUmbMat,
    ...sharedClothMats,
  );

  for (const b of BUILDINGS) {
    if (b.id === 'mehrauli_qutub') {
      // Authentic 5-Tier Fluted Qutub Minar with Carved Balconies & Golden Heritage Uplight
      const qutubGroup = new THREE.Group();
      qutubGroup.position.set(b.x, 0, b.z);

      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(8.4, 9.5, 3, 20), sandstoneMat);
      plinth.position.y = 1.5;
      plinth.castShadow = !isSoftwareGl;
      qutubGroup.add(plinth);

      const qutubWarmMat = new THREE.MeshStandardMaterial({
        map: textures.sandstone,
        normalMap: textures.sandstoneNormal,
        color: 0xffffff,
        emissive: 0xd97706,
        emissiveIntensity: 0.18,
        roughness: 0.82,
      });
      dynamicBuildingEmissiveMats.push(qutubWarmMat);

      const tiers = [
        { rBot: 6.5, rTop: 5.2, h: 14, y: 10 },
        { rBot: 5.0, rTop: 4.1, h: 12, y: 23 },
        { rBot: 3.9, rTop: 3.1, h: 10, y: 34 },
        { rBot: 2.9, rTop: 2.3, h: 8, y: 43 },
        { rBot: 2.2, rTop: 1.75, h: 6, y: 50 },
      ];
      for (let t = 0; t < tiers.length; t++) {
        const tier = tiers[t];
        const tierMat =
          t >= 3
            ? new THREE.MeshStandardMaterial({
                color: 0xf1ede4,
                emissive: 0xfde68a,
                emissiveIntensity: 0.22,
                roughness: 0.52,
              })
            : qutubWarmMat;
        const cyl = new THREE.Mesh(
          new THREE.CylinderGeometry(tier.rTop, tier.rBot, tier.h, 24),
          tierMat,
        );
        cyl.position.y = tier.y;
        cyl.castShadow = !isSoftwareGl;
        qutubGroup.add(cyl);

        const balcony = new THREE.Mesh(
          new THREE.CylinderGeometry(tier.rTop + 0.68, tier.rTop + 0.3, 0.95, 24),
          parapetMat,
        );
        balcony.position.y = tier.y + tier.h * 0.5;
        qutubGroup.add(balcony);
      }

      const cupola = new THREE.Mesh(
        new THREE.ConeGeometry(2.0, 3.8, 16),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.65 }),
      );
      cupola.position.y = 54.5;
      qutubGroup.add(cupola);

      root.add(qutubGroup);
      raycastObstacles.push(qutubGroup);
      continue;
    }

    if (b.id === 'hk_fort_main') {
      // Hauz Khas Fort & Firoz Shah Madrasa overlooking the Lake
      const fortGroup = new THREE.Group();
      fortGroup.position.set(b.x, 0, b.z);

      const fortMat = new THREE.MeshStandardMaterial({
        map: textures.sandstone,
        normalMap: textures.sandstoneNormal,
        color: 0xffffff,
        emissive: 0xb45309,
        emissiveIntensity: 0.14,
        roughness: 0.86,
      });
      dynamicBuildingEmissiveMats.push(fortMat);

      const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(b.w, 11, b.d), fortMat);
      mainBlock.position.y = 5.5;
      mainBlock.castShadow = !isSoftwareGl;
      mainBlock.receiveShadow = !isSoftwareGl;
      fortGroup.add(mainBlock);

      const upperWall = new THREE.Mesh(new THREE.BoxGeometry(b.w - 4, 4, b.d - 4), fortMat);
      upperWall.position.y = 13;
      fortGroup.add(upperWall);

      for (const dx of [-12, 0, 12]) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 3.5, 14), fortMat);
        drum.position.set(dx, 16.5, 0);
        fortGroup.add(drum);
        const dome = new THREE.Mesh(
          new THREE.SphereGeometry(3.5, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
          new THREE.MeshStandardMaterial({ color: 0xded3c3, roughness: 0.72 }),
        );
        dome.position.set(dx, 18.2, 0);
        fortGroup.add(dome);
      }

      for (let px = -16; px <= 16; px += 8) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 9.5, 2.2), fortMat);
        pillar.position.set(px, 4.75, b.d * 0.5 + 1.2);
        fortGroup.add(pillar);
      }

      if (b.signText) {
        const sTex = createSignboardTexture(b.signText, '#28180e', '#f59e0b', maxAnisotropy);
        disposableTexs.push(sTex);
        const sMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(14, 3.2),
          new THREE.MeshBasicMaterial({ map: sTex }),
        );
        sMesh.position.set(0, 9.5, b.d * 0.5 + 0.15);
        fortGroup.add(sMesh);
      }

      root.add(fortGroup);
      raycastObstacles.push(fortGroup);
      continue;
    }

    // 5A-NCR: Iconic Delhi NCR Landmark Styles (Masjid, Red Fort, India Gate, CP Colonnade, CyberHub Tower)
    if (b.style === 'masjid') {
      // Stained white plaster Jama Masjid wall with green trim, geometric battlements, twin minarets & domes (matches reference!)
      const mjGroup = new THREE.Group();
      mjGroup.position.set(b.x, 0, b.z);
      const mjTex = textures.masjidWall.clone();
      mjTex.needsUpdate = true;
      mjTex.repeat.set(Math.max(1, Math.round(b.w / 10)), Math.max(1, Math.round(b.h / 10)));
      const mjWallMat = new THREE.MeshStandardMaterial({
        map: mjTex,
        color: 0xf4ecdc,
        roughness: 0.92,
      });
      const mjGreenMat = new THREE.MeshStandardMaterial({
        color: 0x15803d,
        roughness: 0.62,
      });
      const mjCapMat = new THREE.MeshStandardMaterial({
        color: 0xf6f0e4,
        roughness: 0.72,
      });
      disposableMats.push(mjWallMat, mjGreenMat, mjCapMat);

      const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mjWallMat);
      mainBlock.position.y = b.h * 0.5;
      mainBlock.castShadow = !isSoftwareGl;
      mainBlock.receiveShadow = !isSoftwareGl;
      mjGroup.add(mainBlock);

      // Bold green horizontal trim band near roofline
      const greenBand = new THREE.Mesh(
        new THREE.BoxGeometry(b.w + 0.7, 0.72, b.d + 0.7),
        mjGreenMat,
      );
      greenBand.position.y = b.h - 0.5;
      mjGroup.add(greenBand);

      // Pointed Mughal battlements around top parapet
      const merlonCountX = Math.max(4, Math.floor(b.w / 2.2));
      for (let i = 0; i < merlonCountX; i++) {
        const mx = -b.w * 0.46 + (i / Math.max(1, merlonCountX - 1)) * (b.w * 0.92);
        const merlonF = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 0.45), mjWallMat);
        merlonF.position.set(mx, b.h + 0.75, b.d * 0.48);
        const merlonB = merlonF.clone();
        merlonB.position.z = -b.d * 0.48;
        mjGroup.add(merlonF, merlonB);
      }

      // Central onion dome with green base ring
      const domeRadius = Math.min(b.w, b.d) * 0.28;
      const domeBase = new THREE.Mesh(
        new THREE.CylinderGeometry(domeRadius * 0.98, domeRadius * 1.05, 1.4, 18),
        mjGreenMat,
      );
      domeBase.position.y = b.h + 0.8;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(domeRadius, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
        mjCapMat,
      );
      dome.position.y = b.h + 1.3;
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.2, 8), mjGreenMat);
      finial.position.y = b.h + 1.3 + domeRadius + 0.8;
      mjGroup.add(domeBase, dome, finial);

      // Twin tall minarets flanking rear/corners
      for (const sx of [-b.w * 0.46, b.w * 0.46]) {
        const minH = b.h + 14;
        const shaft = new THREE.Mesh(
          new THREE.CylinderGeometry(0.85, 1.15, minH, 12),
          mjWallMat,
        );
        shaft.position.set(sx, minH * 0.5, -b.d * 0.36);
        shaft.castShadow = !isSoftwareGl;
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.75, 12), mjGreenMat);
        ring.position.set(sx, minH - 3.0, -b.d * 0.36);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), mjCapMat);
        cap.position.set(sx, minH + 0.4, -b.d * 0.36);
        mjGroup.add(shaft, ring, cap);
      }

      if (b.signText) {
        const sTex = createSignboardTexture(b.signText, '#0e2818', '#4ade80', maxAnisotropy);
        disposableTexs.push(sTex);
        const sMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.min(b.w * 0.6, 16), 3.0),
          new THREE.MeshBasicMaterial({ map: sTex }),
        );
        sMesh.position.set(0, Math.min(b.h - 2.6, 7.2), b.d * 0.5 + 0.16);
        mjGroup.add(sMesh);
      }
      root.add(mjGroup);
      raycastObstacles.push(mjGroup);
      continue;
    }

    if (b.style === 'red_fort') {
      // Monumental Mughal Red Fort (Lal Qila) ramparts, octagonal turrets & tricolor
      const rfGroup = new THREE.Group();
      rfGroup.position.set(b.x, 0, b.z);
      const rfMat = new THREE.MeshStandardMaterial({
        map: textures.sandstone,
        normalMap: textures.sandstoneNormal,
        color: 0xb94d38,
        roughness: 0.86,
      });
      const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.65 });
      disposableMats.push(rfMat, marbleMat);

      const wall = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h * 0.72, b.d), rfMat);
      wall.position.y = b.h * 0.36;
      wall.castShadow = !isSoftwareGl;
      wall.receiveShadow = !isSoftwareGl;
      rfGroup.add(wall);

      // Central Lahore Gate Pavilion
      const gate = new THREE.Mesh(new THREE.BoxGeometry(26, b.h, b.d + 4), rfMat);
      gate.position.y = b.h * 0.5;
      rfGroup.add(gate);
      for (const tx of [-12, 12]) {
        const turret = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, b.h + 5, 8), rfMat);
        turret.position.set(tx, (b.h + 5) * 0.5, b.d * 0.5 + 1.2);
        const chhatri = new THREE.Mesh(new THREE.SphereGeometry(2.8, 12, 10), marbleMat);
        chhatri.position.set(tx, b.h + 6.4, b.d * 0.5 + 1.2);
        rfGroup.add(turret, chhatri);
      }
      // Corner bastions
      for (const bx of [-b.w * 0.48, b.w * 0.48]) {
        const bastion = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 6.2, b.h * 0.82, 10), rfMat);
        bastion.position.set(bx, b.h * 0.41, b.d * 0.32);
        rfGroup.add(bastion);
      }
      // Flagpole with Indian Tricolor
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 18, 6), marbleMat);
      mast.position.set(0, b.h + 9, b.d * 0.4);
      const saffron = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.35, 0.14), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
      saffron.position.set(3.25, b.h + 16.5, b.d * 0.4);
      const white = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.35, 0.14), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
      white.position.set(3.25, b.h + 15.15, b.d * 0.4);
      const green = new THREE.Mesh(new THREE.BoxGeometry(6.5, 1.35, 0.14), new THREE.MeshBasicMaterial({ color: 0x15803d }));
      green.position.set(3.25, b.h + 13.8, b.d * 0.4);
      rfGroup.add(mast, saffron, white, green);

      if (b.signText) {
        const sTex = createSignboardTexture(b.signText, '#3b1510', '#fbbf24', maxAnisotropy);
        disposableTexs.push(sTex);
        const sMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(18, 3.2),
          new THREE.MeshBasicMaterial({ map: sTex }),
        );
        sMesh.position.set(0, 11.5, b.d * 0.5 + 2.2);
        rfGroup.add(sMesh);
      }
      root.add(rfGroup);
      raycastObstacles.push(rfGroup);
      continue;
    }

    if (b.style === 'india_gate') {
      // Iconic India Gate Sandstone Triumphal Arch with Hollow Passage & Amar Jawan Jyoti
      const igGroup = new THREE.Group();
      igGroup.position.set(b.x, 0, b.z);
      const igMat = new THREE.MeshStandardMaterial({
        map: textures.sandstone,
        color: 0xd9a875,
        roughness: 0.84,
      });
      const darkArch = new THREE.MeshStandardMaterial({ color: 0x8b6240, roughness: 0.9 });
      disposableMats.push(igMat, darkArch);

      // Left & Right Massive Piers
      const pierW = b.w * 0.3;
      const pierH = b.h * 0.68;
      for (const sx of [-b.w * 0.35, b.w * 0.35]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(pierW, pierH, b.d), igMat);
        pier.position.set(sx, pierH * 0.5, 0);
        pier.castShadow = !isSoftwareGl;
        igGroup.add(pier);
      }
      // Upper Attic & Stepped Cornice Crown
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h * 0.24, b.d), igMat);
      lintel.position.y = pierH + b.h * 0.12;
      lintel.castShadow = !isSoftwareGl;
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(b.w + 2.8, 2.2, b.d + 2.8), darkArch);
      cornice.position.y = pierH + b.h * 0.25;
      const topStep = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.84, 3.2, b.d * 0.82), igMat);
      topStep.position.y = pierH + b.h * 0.31;
      const domeBowl = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 1.4, 16), darkArch);
      domeBowl.position.y = pierH + b.h * 0.36;
      igGroup.add(lintel, cornice, topStep, domeBowl);

      // Amar Jawan Memorial Plinth + warm glowing flame
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.4, 4.2), new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.7 }));
      plinth.position.y = 0.7;
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 1.4, 8),
        new THREE.MeshBasicMaterial({ color: 0xf97316 }),
      );
      flame.position.y = 2.0;
      igGroup.add(plinth, flame);

      if (b.signText) {
        const sTex = createSignboardTexture(b.signText, '#3b2410', '#fbbf24', maxAnisotropy);
        disposableTexs.push(sTex);
        const sMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(18, 3.0),
          new THREE.MeshBasicMaterial({ map: sTex }),
        );
        sMesh.position.set(0, pierH + 4.2, b.d * 0.5 + 0.2);
        igGroup.add(sMesh);
        const sBack = sMesh.clone();
        sBack.rotation.y = Math.PI;
        sBack.position.z = -b.d * 0.5 - 0.2;
        igGroup.add(sBack);
      }
      root.add(igGroup);
      raycastObstacles.push(igGroup);
      continue;
    }

    if (b.style === 'colonnade') {
      // White Colonial Arched Veranda Blocks (Connaught Place Inner Circle)
      const cpGroup = new THREE.Group();
      cpGroup.position.set(b.x, 0, b.z);
      const whiteColMat = new THREE.MeshStandardMaterial({
        color: b.color,
        roughness: 0.78,
      });
      const darkVoidMat = new THREE.MeshStandardMaterial({ color: 0x201d19, roughness: 0.9 });
      disposableMats.push(whiteColMat, darkVoidMat);

      const core = new THREE.Mesh(new THREE.BoxGeometry(b.w - 3, b.h, b.d - 3), darkVoidMat);
      core.position.y = b.h * 0.5;
      const upper = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h * 0.45, b.d), whiteColMat);
      upper.position.y = b.h * 0.78;
      upper.castShadow = !isSoftwareGl;
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(b.w + 1.2, 0.9, b.d + 1.2), whiteColMat);
      cornice.position.y = b.h + 0.45;
      cpGroup.add(core, upper, cornice);

      // Iconic White Colonnade Pillars along front & rear veranda
      const pillarCount = Math.max(4, Math.floor(b.w / 6.2));
      for (let i = 0; i < pillarCount; i++) {
        const px = -b.w * 0.46 + (i / Math.max(1, pillarCount - 1)) * (b.w * 0.92);
        for (const pz of [-b.d * 0.48, b.d * 0.48]) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, b.h * 0.62, 10), whiteColMat);
          p.position.set(px, b.h * 0.31, pz);
          p.castShadow = !isSoftwareGl;
          cpGroup.add(p);
        }
      }
      if (b.signText) {
        const sTex = createSignboardTexture(b.signText, '#161618', b.accentColor ?? '#f59e0b', maxAnisotropy);
        disposableTexs.push(sTex);
        const sMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.min(b.w * 0.78, 18), 2.8),
          new THREE.MeshBasicMaterial({ map: sTex }),
        );
        sMesh.position.set(0, b.h * 0.78, b.d * 0.5 + 0.16);
        cpGroup.add(sMesh);
      }
      root.add(cpGroup);
      raycastObstacles.push(cpGroup);
      continue;
    }

    if (b.style === 'cyber_tower') {
      // Sleek Gurgaon CyberHub & Noida Sec 18 Glass Skyscraper
      const ctGroup = new THREE.Group();
      ctGroup.position.set(b.x, 0, b.z);
      const towerMesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mallGlassMat);
      towerMesh.position.y = b.h * 0.5;
      towerMesh.castShadow = !isSoftwareGl;
      towerMesh.receiveShadow = !isSoftwareGl;
      ctGroup.add(towerMesh);

      const bandMat = new THREE.MeshStandardMaterial({
        color: b.accentColor ?? '#06b6d4',
        emissive: b.accentColor ?? '#06b6d4',
        emissiveIntensity: 0.35,
      });
      nightAccentMats.push({ mat: bandMat, nightIntensity: 2.2 });
      disposableMats.push(bandMat);

      const crown = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.8, 1.4, b.d + 0.8), bandMat);
      crown.position.y = b.h - 1.2;
      ctGroup.add(crown);

      const spire = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.58, 7.5, b.d * 0.58), mallGlassMat);
      spire.position.y = b.h + 3.75;
      ctGroup.add(spire);

      if (b.signText) {
        const sTex = createSignboardTexture(b.signText, '#071422', b.accentColor ?? '#06b6d4', maxAnisotropy);
        disposableTexs.push(sTex);
        const sMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(Math.min(b.w * 0.82, 20), 3.4),
          new THREE.MeshBasicMaterial({ map: sTex }),
        );
        sMesh.position.set(0, Math.min(b.h - 5, 16), b.d * 0.5 + 0.16);
        ctGroup.add(sMesh);
      }
      root.add(ctGroup);
      raycastObstacles.push(ctGroup);
      continue;
    }

    // Standard Multi-Part Weathered Indian Building (matching NKB screenshot hues, shutters, awnings & balcony laundry!)
    const bGroup = new THREE.Group();
    bGroup.position.set(b.x, 0, b.z);

    const isMall = b.style === 'mall';
    const isHeritage = b.style === 'heritage' || b.style === 'temple_arch';

    const wallMat = isMall
      ? mallGlassMat
      : isHeritage
        ? sandstoneMat
        : new THREE.MeshStandardMaterial({
            map: textures.buildingFacade,
            normalMap: textures.buildingFacadeNormal,
            normalScale: new THREE.Vector2(0.85, 0.85),
            emissive: 0xffffff,
            emissiveMap: textures.buildingEmissive,
            emissiveIntensity: 1.0,
            color: b.color,
            roughness: 0.82,
            metalness: 0.06,
          });
    if (!isMall && !isHeritage) {
      dynamicBuildingEmissiveMats.push(wallMat);
      disposableMats.push(wallMat);
    }

    const mainHull = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), wallMat);
    mainHull.position.y = b.h * 0.5;
    mainHull.castShadow = !isSoftwareGl;
    mainHull.receiveShadow = !isSoftwareGl;
    bGroup.add(mainHull);

    // Gritty stone ground plinth & corner pilasters
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(b.w + 0.6, 1.4, b.d + 0.6),
      parapetMat,
    );
    plinth.position.y = 0.7;
    bGroup.add(plinth);

    for (const [cx, cz] of [
      [-b.w * 0.5, -b.d * 0.5],
      [b.w * 0.5, -b.d * 0.5],
      [-b.w * 0.5, b.d * 0.5],
      [b.w * 0.5, b.d * 0.5],
    ]) {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.68, b.h + 0.3, 0.68), parapetMat);
      pilaster.position.set(cx, b.h * 0.5, cz);
      bGroup.add(pilaster);
    }

    const roofRim = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.8, 0.75, b.d + 0.8), parapetMat);
    roofRim.position.y = b.h + 0.35;
    bGroup.add(roofRim);

    // Authentic Indian Balcony Railings + Hanging Laundry Clotheslines on residential apartments only
    if (b.style === 'apartment' && b.h >= 10) {
      const balcY = 4.9;
      for (const faceZ of [b.d * 0.5 + 0.35, -b.d * 0.5 - 0.35]) {
        const ledge = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.92, 0.22, 0.8), parapetMat);
        ledge.position.set(0, balcY - 0.45, faceZ);
        const topBar = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.9, 0.08, 0.08), sharedRailMat);
        topBar.position.set(0, balcY + 0.45, faceZ + (faceZ > 0 ? 0.34 : -0.34));
        bGroup.add(ledge, topBar);

        const clothCount = Math.min(5, Math.max(2, Math.floor(b.w / 3.6)));
        for (let c = 0; c < clothCount; c++) {
          const cx = -b.w * 0.36 + (c / Math.max(1, clothCount - 1)) * (b.w * 0.72);
          const cMat = sharedClothMats[Math.abs(Math.floor(c + b.x)) % sharedClothMats.length];
          const sheet = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.12, 0.06), cMat);
          sheet.position.set(cx, balcY, faceZ + (faceZ > 0 ? 0.38 : -0.38));
          bGroup.add(sheet);
        }
      }
    }

    // Rooftop Nightlife Lounge Pergola & Glowing Bar on South Delhi Cafes
    if (b.style === 'cafe') {
      const barGlowMat = new THREE.MeshStandardMaterial({
        color: b.accentColor ?? '#f59e0b',
        emissive: b.accentColor ?? '#f59e0b',
        emissiveIntensity: 0.0,
      });
      nightAccentMats.push({ mat: barGlowMat, nightIntensity: 1.6 });
      disposableMats.push(barGlowMat);

      for (const [px, pz] of [
        [-b.w * 0.34, -b.d * 0.32],
        [b.w * 0.34, -b.d * 0.32],
        [-b.w * 0.34, b.d * 0.32],
        [b.w * 0.34, b.d * 0.32],
      ]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.8, 6), sharedPergolaMat);
        post.position.set(px, b.h + 1.8, pz);
        bGroup.add(post);
      }
      const canopyFrame = new THREE.Mesh(
        new THREE.BoxGeometry(b.w * 0.76, 0.16, b.d * 0.72),
        sharedPergolaMat,
      );
      canopyFrame.position.set(0, b.h + 3.2, 0);
      bGroup.add(canopyFrame);

      const barCounter = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.48, 1.0, 1.1), barGlowMat);
      barCounter.position.set(0, b.h + 1.0, -b.d * 0.15);
      bGroup.add(barCounter);
    } else if (!isHeritage && b.style !== 'vendor') {
      // Authentic Delhi rooftop: Black ribbed Sintex-style water tanks + AC unit + satellite dish (shared geometries)
      const tankA = new THREE.Mesh(sharedTankAGeo, sharedSintexTankMat);
      tankA.position.set(b.w * 0.24, b.h + 1.6, -b.d * 0.18);
      const tankB = new THREE.Mesh(sharedTankBGeo, sharedSintexTankMat);
      tankB.position.set(b.w * 0.24 - 1.9, b.h + 1.38, -b.d * 0.18);
      const acUnit = new THREE.Mesh(sharedAcUnitGeo, parapetMat);
      acUnit.position.set(-b.w * 0.24, b.h + 1.1, b.d * 0.18);
      const dish = new THREE.Mesh(sharedDishGeo, sharedDishMat);
      dish.position.set(-b.w * 0.28, b.h + 1.75, -b.d * 0.24);
      dish.rotation.x = 0.65;
      bGroup.add(tankA, tankB, acUnit, dish);
    }

    // Corrugated Slanted Yellow/Blue/Coral Shop Awnings + Metal Rolling Shutters (shared shutter mat!)
    if (b.style === 'cafe' || b.style === 'commercial' || b.style === 'vendor' || isMall) {
      const awningColor =
        b.style === 'cafe' ? '#eab308' : b.style === 'vendor' ? '#0284c7' : (b.accentColor ?? '#d97706');
      const accent = new THREE.MeshStandardMaterial({
        color: awningColor,
        roughness: 0.56,
        metalness: 0.2,
      });
      const neonStripMat = new THREE.MeshStandardMaterial({
        color: b.accentColor ?? '#f59e0b',
        emissive: b.accentColor ?? '#f59e0b',
        emissiveIntensity: 0.0,
      });
      nightAccentMats.push({ mat: neonStripMat, nightIntensity: 1.75 });
      disposableMats.push(accent, neonStripMat);

      const canopy = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.92, 0.22, 2.9), accent);
      canopy.position.set(0, Math.min(3.8, b.h * 0.62), b.d * 0.5 + 1.35);
      canopy.rotation.x = 0.22;
      canopy.castShadow = !isSoftwareGl;
      bGroup.add(canopy);

      if (!isMall && b.style !== 'vendor') {
        const shutter = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.48, 3.0, 0.16), sharedShutterMat);
        shutter.position.set(0, 1.5, b.d * 0.5 + 0.08);
        bGroup.add(shutter);
      }

      const neonLine = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.84, 0.16, 0.16), neonStripMat);
      neonLine.position.set(0, Math.min(3.6, b.h * 0.62) - 0.18, b.d * 0.5 + 2.75);
      bGroup.add(neonLine);

      if (b.style === 'cafe') {
        for (const ux of [-b.w * 0.28, b.w * 0.28]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 6), tankMat);
          pole.position.set(ux, 1.1, b.d * 0.5 + 2.0);
          const umb = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.55, 8), sharedUmbMat);
          umb.position.set(ux, 2.25, b.d * 0.5 + 2.0);
          bGroup.add(pole, umb);
        }
      }
    }

    if (b.signText) {
      const sTex = createSignboardTexture(
        b.signText,
        '#14100b',
        b.accentColor ?? '#f59e0b',
        maxAnisotropy,
      );
      disposableTexs.push(sTex);
      const signGeo = new THREE.PlaneGeometry(Math.min(b.w * 0.8, 12.6), 2.5);
      const signMat = new THREE.MeshBasicMaterial({ map: sTex });
      const signMesh = new THREE.Mesh(signGeo, signMat);
      signMesh.position.set(0, Math.min(b.h - 1.35, 5.55), b.d * 0.5 + 0.46);
      bGroup.add(signMesh);

      const backSign = signMesh.clone();
      backSign.rotation.y = Math.PI;
      backSign.position.z = -b.d * 0.5 - 0.46;
      bGroup.add(backSign);
      disposableGeos.push(signGeo);
      disposableMats.push(signMat);
    }

    root.add(bGroup);
    raycastObstacles.push(bGroup);
  }

  // 5B. Colorful Triangular Indian Bunting / Toran Festoons + Night Edison Bulbs + Overhead Delhi Power Cables (batched single draw call!)
  const drainMat = new THREE.MeshStandardMaterial({ color: 0x3b3835, roughness: 0.94 });
  for (const dx of [-8.4, 8.4]) {
    const drain = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 108), drainMat);
    drain.position.set(dx, 0.06, -12);
    root.add(drain);
  }
  disposableMats.push(drainMat);

  const wirePositions: number[] = [];
  const pushSagWire = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, sag: number) => {
    const segs = 6;
    for (let s = 0; s < segs; s++) {
      const t0 = s / segs;
      const t1 = (s + 1) / segs;
      const y0 = ay + (by - ay) * t0 - Math.sin(t0 * Math.PI) * sag;
      const y1 = ay + (by - ay) * t1 - Math.sin(t1 * Math.PI) * sag;
      wirePositions.push(
        ax + (bx - ax) * t0, y0, az + (bz - az) * t0,
        ax + (bx - ax) * t1, y1, az + (bz - az) * t1,
      );
    }
  };
  const poleZs = [-52, -32, -12, 8, 28];
  for (const sideX of [-9.4, 9.4]) {
    for (let i = 0; i < poleZs.length - 1; i++) {
      pushSagWire(sideX, 6.8, poleZs[i], sideX, 6.8, poleZs[i + 1], 0.55);
      pushSagWire(sideX, 6.45, poleZs[i], sideX, 6.45, poleZs[i + 1], 0.72);
    }
  }
  pushSagWire(-9.4, 6.7, -12, 9.4, 6.7, -12, 0.65);
  pushSagWire(-9.4, 6.55, 8, 9.4, 6.55, 8, 0.75);
  const powerWireGeo = new THREE.BufferGeometry();
  powerWireGeo.setAttribute('position', new THREE.Float32BufferAttribute(wirePositions, 3));
  const powerWireMat = new THREE.LineBasicMaterial({ color: 0x16181c });
  root.add(new THREE.LineSegments(powerWireGeo, powerWireMat));
  disposableGeos.push(powerWireGeo);
  disposableMats.push(powerWireMat);

  const festoonWireMat = new THREE.MeshBasicMaterial({ color: 0x1e2124 });
  const festoonBulbMat = new THREE.MeshStandardMaterial({
    color: 0xcab08a,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.0,
    roughness: 0.35,
  });
  const flagPalette = [0x0284c7, 0xfacc15, 0xef4444, 0xf8fafc];
  const flagGeo = new THREE.ConeGeometry(0.32, 0.72, 3);
  flagGeo.rotateX(Math.PI);
  const flagMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });

  const festoonCurves: THREE.CatmullRomCurve3[] = [];
  for (const fz of [-46, -34, -22, -10, 2, 14]) {
    festoonCurves.push(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-13.8, 7.6, fz),
        new THREE.Vector3(0, 5.9, fz + 2.4),
        new THREE.Vector3(13.8, 7.6, fz),
      ]),
    );
  }
  for (const fx of [136, 160, 184, 208]) {
    festoonCurves.push(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(fx, 7.9, -592),
        new THREE.Vector3(fx + 2, 6.2, -580),
        new THREE.Vector3(fx, 7.9, -568),
      ]),
    );
  }

  const bulbsPerSpan = 16;
  const bulbGeo = new THREE.SphereGeometry(0.085, 6, 6);
  const festoonBulbInst = new THREE.InstancedMesh(
    bulbGeo,
    festoonBulbMat,
    festoonCurves.length * bulbsPerSpan,
  );
  const buntingInst = new THREE.InstancedMesh(
    flagGeo,
    flagMat,
    festoonCurves.length * bulbsPerSpan,
  );
  const fDummy = new THREE.Object3D();
  const fColor = new THREE.Color();
  let fIdx = 0;

  for (const curve of festoonCurves) {
    const wireGeo = new THREE.TubeGeometry(curve, 16, 0.032, 5, false);
    root.add(new THREE.Mesh(wireGeo, festoonWireMat));
    disposableGeos.push(wireGeo);

    for (let b = 0; b < bulbsPerSpan; b++) {
      const pt = curve.getPoint((b + 0.5) / bulbsPerSpan);
      fDummy.position.copy(pt);
      fDummy.rotation.set(0, 0, 0);
      fDummy.scale.set(1, 1, 1);
      fDummy.updateMatrix();
      festoonBulbInst.setMatrixAt(fIdx, fDummy.matrix);

      fDummy.position.set(pt.x, pt.y - 0.34, pt.z);
      fDummy.rotation.set(0, b * 0.5, 0);
      fDummy.updateMatrix();
      buntingInst.setMatrixAt(fIdx, fDummy.matrix);
      fColor.setHex(flagPalette[b % flagPalette.length]);
      buntingInst.setColorAt(fIdx, fColor);
      fIdx++;
    }
  }
  festoonBulbInst.computeBoundingSphere();
  buntingInst.computeBoundingSphere();
  if (buntingInst.instanceColor) buntingInst.instanceColor.needsUpdate = true;
  root.add(festoonBulbInst, buntingInst);
  disposableGeos.push(bulbGeo, flagGeo);
  disposableMats.push(festoonWireMat, festoonBulbMat, flagMat);

  // 6. Delhi Metro Elevated Viaduct + Illuminated 4-Coach Metro Train
  const metroGroup = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x7c8591, roughness: 0.85 });
  disposableMats.push(concreteMat);

  const viaductDeck = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.5, 580), concreteMat);
  viaductDeck.position.set(112, 9.5, 20);
  viaductDeck.castShadow = !isSoftwareGl;
  metroGroup.add(viaductDeck);

  const pierCount = 24;
  const pierGeo = new THREE.CylinderGeometry(1.15, 1.35, 9.5, 10);
  const pierInst = new THREE.InstancedMesh(pierGeo, concreteMat, pierCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < pierCount; i++) {
    dummy.position.set(112, 4.75, -260 + i * 24);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    pierInst.setMatrixAt(i, dummy.matrix);
  }
  pierInst.computeBoundingSphere();
  metroGroup.add(pierInst);

  const metroRoofMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.5 });
  for (const [mz, label] of [
    [-10, 'HAUZ KHAS METRO'],
    [160, 'SAKET METRO'],
  ] as const) {
    const stationCanopy = new THREE.Mesh(new THREE.BoxGeometry(14, 1.2, 42), metroRoofMat);
    stationCanopy.position.set(112, 13.8, mz);
    metroGroup.add(stationCanopy);
    const metroSignTex = createSignboardTexture(label, '#0f172a', '#38bdf8', maxAnisotropy);
    const metroSign = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 2.8),
      new THREE.MeshBasicMaterial({ map: metroSignTex }),
    );
    metroSign.position.set(104.8, 12.2, mz);
    metroSign.rotation.y = -Math.PI / 2;
    metroGroup.add(metroSign);
    disposableTexs.push(metroSignTex);
  }
  disposableMats.push(metroRoofMat);

  const metroTrainGroup = new THREE.Group();
  const trainSteelMat = new THREE.MeshStandardMaterial({ color: 0xd4dbe4, roughness: 0.28, metalness: 0.65 });
  const trainWindowMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0xfde68a,
    emissiveIntensity: 0.0,
    roughness: 0.15,
    metalness: 0.4,
  });
  nightAccentMats.push({ mat: trainWindowMat, nightIntensity: 1.5 });
  const trainStripeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 });
  for (let c = 0; c < 4; c++) {
    const coach = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.1, 13.5), trainSteelMat);
    coach.position.set(0, 1.8, (c - 1.5) * 14.4);
    metroTrainGroup.add(coach);
    const winBand = new THREE.Mesh(new THREE.BoxGeometry(3.24, 1.0, 12.2), trainWindowMat);
    winBand.position.set(0, 2.25, (c - 1.5) * 14.4);
    metroTrainGroup.add(winBand);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.45, 13.55), trainStripeMat);
    stripe.position.set(0, 1.35, (c - 1.5) * 14.4);
    metroTrainGroup.add(stripe);
  }
  metroTrainGroup.position.set(112, 10.25, 0);
  metroGroup.add(metroTrainGroup);
  root.add(metroGroup);
  disposableMats.push(trainSteelMat, trainWindowMat, trainStripeMat);

  // 7. Natural South Delhi Foliage: Multi-Tier Dark Neem Trees + Royal Palms
  const treePositions: Array<[number, number, number]> = [];
  for (const r of ROADS) {
    const isH = Math.abs(r.x2 - r.x1) >= Math.abs(r.z2 - r.z1);
    const len = isH ? Math.abs(r.x2 - r.x1) : Math.abs(r.z2 - r.z1);
    const steps = Math.floor(len / 28);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const rx = r.x1 + (r.x2 - r.x1) * t;
      const rz = r.z1 + (r.z2 - r.z1) * t;
      const offset = r.width * 0.5 + 4.4;
      const tx = isH ? rx : rx + (i % 2 === 0 ? offset : -offset);
      const tz = isH ? rz + (i % 2 === 0 ? offset : -offset) : rz;
      let blocked = Math.abs(tx) < 16 && tz < -25 && tz > -64;
      for (const b of BUILDINGS) {
        if (Math.abs(tx - b.x) < b.w * 0.55 + 2.8 && Math.abs(tz - b.z) < b.d * 0.55 + 2.8) {
          blocked = true;
          break;
        }
      }
      if (!blocked) treePositions.push([tx, tz, 0.9 + ((i * 37) % 30) / 100]);
    }
  }
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2;
    const rad = 52 + (i % 4) * 10;
    const tx = -72 + Math.cos(angle) * rad;
    const tz = -112 + Math.sin(angle) * (rad * 0.72);
    if (
      (Math.abs(tx - -68) > 42 || Math.abs(tz - -108) > 28) &&
      !(Math.abs(tx) < 16 && tz < -25 && tz > -64)
    ) {
      treePositions.push([tx, tz, 1.0 + (i % 5) * 0.1]);
    }
  }

  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.38, 3.8, 8);
  const crownGeo = new THREE.DodecahedronGeometry(1.72, 1);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.96 });
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.97, metalness: 0.0 });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treePositions.length * 5);
  crownInst.castShadow = false;
  const treeColor = new THREE.Color();

  treePositions.forEach(([tx, tz, sc], idx) => {
    const yaw = idx * 1.37;
    dummy.position.set(tx, 1.85 * sc, tz);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    // 5 asymmetrical neem/peepal foliage clusters per tree for natural Delhi avenue silhouette
    const lobes: Array<[number, number, number, number, number, number, number]> = [
      [0, 4.35, 0, 1.22, 0.86, 1.18, 0],
      [1.05, 4.9, 0.45, 0.92, 0.7, 0.88, 0.025],
      [-0.95, 4.65, -0.55, 0.88, 0.68, 0.9, -0.015],
      [0.35, 5.45, -0.45, 0.78, 0.62, 0.76, 0.03],
      [-0.5, 4.15, 0.95, 0.84, 0.64, 0.8, -0.02],
    ];
    treeColor.setHSL(0.25 + (idx % 5) * 0.012, 0.44, 0.075 + (idx % 4) * 0.015);
    lobes.forEach(([ox, oy, oz, sx, sy, sz, lumOff], lIdx) => {
      const rx = ox * Math.cos(yaw) - oz * Math.sin(yaw);
      const rz = ox * Math.sin(yaw) + oz * Math.cos(yaw);
      dummy.position.set(tx + rx * sc, oy * sc, tz + rz * sc);
      dummy.rotation.set(lIdx * 0.5, yaw + lIdx * 1.1, lIdx * 0.3);
      dummy.scale.set(sc * sx, sc * sy, sc * sz);
      dummy.updateMatrix();
      crownInst.setMatrixAt(idx * 5 + lIdx, dummy.matrix);
      crownInst.setColorAt(
        idx * 5 + lIdx,
        treeColor.clone().offsetHSL((lIdx % 3 - 1) * 0.01, 0.02, lumOff),
      );
    });
  });
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
  root.add(trunkInst, crownInst);
  disposableGeos.push(trunkGeo, crownGeo);
  disposableMats.push(trunkMat, crownMat);

  // Royal Palms around Select Citywalk Saket, DLF Emporio & Hauz Khas Lake
  const palmCoords: Array<[number, number]> = [
    [220, 190], [220, 210], [220, 230], [218, 120], [218, 100],
    [-216, -180], [-216, -205], [-34, -84], [-102, -84],
  ];
  const palmTrunkGeo = new THREE.CylinderGeometry(0.16, 0.28, 7.2, 8);
  const palmFrondGeo = new THREE.ConeGeometry(2.3, 1.4, 7);
  const palmFrondMat = new THREE.MeshStandardMaterial({ color: 0x264421, roughness: 0.85 });
  const palmTInst = new THREE.InstancedMesh(palmTrunkGeo, trunkMat, palmCoords.length);
  const palmFInst = new THREE.InstancedMesh(palmFrondGeo, palmFrondMat, palmCoords.length * 2);
  palmCoords.forEach(([px, pz], idx) => {
    dummy.position.set(px, 3.6, pz);
    dummy.rotation.set(0.04 * (idx % 2 ? 1 : -1), idx, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    palmTInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 7.3, pz);
    dummy.rotation.set(0, idx * 0.6, 0);
    dummy.scale.set(1.15, 0.7, 1.15);
    dummy.updateMatrix();
    palmFInst.setMatrixAt(idx * 2, dummy.matrix);

    dummy.position.set(px, 7.8, pz);
    dummy.rotation.set(0, idx * 0.6 + 0.5, 0);
    dummy.scale.set(0.85, 0.85, 0.85);
    dummy.updateMatrix();
    palmFInst.setMatrixAt(idx * 2 + 1, dummy.matrix);
  });
  palmTInst.computeBoundingSphere();
  palmFInst.computeBoundingSphere();
  root.add(palmTInst, palmFInst);
  disposableGeos.push(palmTrunkGeo, palmFrondGeo);
  disposableMats.push(palmFrondMat);

  // 8. Instanced Streetlights + Warm Sodium-Amber Road Light Pools
  const lampPositions: Array<[number, number, number]> = [];
  for (const r of ROADS) {
    const isH = Math.abs(r.x2 - r.x1) >= Math.abs(r.z2 - r.z1);
    const len = isH ? Math.abs(r.x2 - r.x1) : Math.abs(r.z2 - r.z1);
    const steps = Math.max(2, Math.floor(len / 34));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const rx = r.x1 + (r.x2 - r.x1) * t;
      const rz = r.z1 + (r.z2 - r.z1) * t;
      const sideOffset = r.width * 0.5 + 0.8;
      lampPositions.push([
        isH ? rx : rx + sideOffset,
        isH ? rz + sideOffset : rz,
        isH ? 0 : Math.PI / 2,
      ]);
    }
  }
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.15, 6.2, 8);
  const lampHeadGeo = new THREE.BoxGeometry(0.75, 0.2, 0.4);
  const poleMat = new THREE.MeshStandardMaterial({
    map: textures.stripedPole,
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.2,
  });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xfbbf24,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  const poolGeo = new THREE.PlaneGeometry(11.5, 11.5);
  poolGeo.rotateX(-Math.PI / 2);
  const poolMat = new THREE.MeshBasicMaterial({
    map: textures.streetLightPool,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
  const bulbInst = new THREE.InstancedMesh(lampHeadGeo, lampBulbMat, lampPositions.length);
  const lampPoolInst = new THREE.InstancedMesh(poolGeo, poolMat, lampPositions.length);

  lampPositions.forEach(([lx, lz, rot], idx) => {
    dummy.position.set(lx, 3.1, lz);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 6.15, lz);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(lx, 0.14, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    lampPoolInst.setMatrixAt(idx, dummy.matrix);
  });
  poleInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  lampPoolInst.computeBoundingSphere();
  root.add(poleInst, bulbInst, lampPoolInst);
  disposableGeos.push(poleGeo, lampHeadGeo, poolGeo);
  disposableMats.push(poleMat, lampBulbMat, poolMat);

  // 9. Traffic Signals at Major Intersections
  const signalUnits: SignalLightUnit[] = [];
  for (const node of INTERSECTIONS) {
    if (!node.hasSignal) continue;
    const sigGroup = new THREE.Group();
    sigGroup.position.set(node.x + 9.5, 0, node.z + 9.5);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 5.2, 8), poleMat);
    post.position.y = 2.6;
    sigGroup.add(post);

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 1.35, 0.6),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.6 }),
    );
    box.position.y = 5.3;
    sigGroup.add(box);

    const nsRed = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.5 });
    const nsGreen = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.1 });
    const ewRed = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.1 });
    const ewGreen = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.5 });

    const lensGeo = new THREE.SphereGeometry(0.16, 8, 8);
    const l1 = new THREE.Mesh(lensGeo, nsRed);
    l1.position.set(0, 5.6, 0.32);
    const l2 = new THREE.Mesh(lensGeo, nsGreen);
    l2.position.set(0, 5.05, 0.32);
    const l3 = new THREE.Mesh(lensGeo, ewRed);
    l3.position.set(0.32, 5.6, 0);
    const l4 = new THREE.Mesh(lensGeo, ewGreen);
    l4.position.set(0.32, 5.05, 0);
    sigGroup.add(l1, l2, l3, l4);

    root.add(sigGroup);
    signalUnits.push({ x: node.x, z: node.z, nsRed, nsGreen, ewRed, ewGreen });
  }

  // 10. Mission Objective Beacon & 3D GPS Ribbon
  const missionBeacon = new THREE.Group();
  const beamGeo = new THREE.CylinderGeometry(1.1, 1.1, 36, 16, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.y = 18;
  missionBeacon.add(beamMesh);

  const ringGeo = new THREE.RingGeometry(2.2, 3.0, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  });
  const missionRing = new THREE.Mesh(ringGeo, ringMat);
  missionRing.position.y = 0.18;
  missionBeacon.add(missionRing);
  missionBeacon.visible = false;
  root.add(missionBeacon);

  const maxGpsPoints = 64;
  const gpsPositions = new Float32Array(maxGpsPoints * 3);
  const gpsGeo = new THREE.BufferGeometry();
  gpsGeo.setAttribute('position', new THREE.BufferAttribute(gpsPositions, 3));
  gpsGeo.setDrawRange(0, 0);
  const gpsMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, linewidth: 2 });
  const gpsLine = new THREE.Line(gpsGeo, gpsMat);
  gpsLine.frustumCulled = false;
  gpsLine.visible = false;
  root.add(gpsLine);

  // 11. Zebra Crossings, Speed Breakers, Delhi Police Barricades & Bus Shelters
  const zebraGeo = new THREE.PlaneGeometry(0.65, 3.2);
  zebraGeo.rotateX(-Math.PI / 2);
  const zebraCoords: Array<[number, number, number]> = [];
  for (const node of INTERSECTIONS) {
    if (!node.hasSignal) continue;
    for (let s = -4; s <= 4; s += 1.4) {
      zebraCoords.push([node.x + s, node.z - 11.5, 0]);
      zebraCoords.push([node.x + s, node.z + 11.5, 0]);
      zebraCoords.push([node.x - 11.5, node.z + s, Math.PI / 2]);
      zebraCoords.push([node.x + 11.5, node.z + s, Math.PI / 2]);
    }
  }
  const zebraInst = new THREE.InstancedMesh(zebraGeo, laneWhiteMat, zebraCoords.length);
  zebraCoords.forEach(([zx, zz, rot], idx) => {
    dummy.position.set(zx, 0.128, zz);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    zebraInst.setMatrixAt(idx, dummy.matrix);
  });
  zebraInst.computeBoundingSphere();
  root.add(zebraInst);
  disposableGeos.push(zebraGeo);

  const breakerMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 });
  const policeBarrierMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.5, metalness: 0.3 });
  disposableMats.push(breakerMat, policeBarrierMat);

  for (const [bx, bz, rot] of [
    [0, -2, 0],
    [240, -100, 0],
    [-200, 120, 0],
  ]) {
    const breaker = new THREE.Mesh(new THREE.BoxGeometry(12, 0.14, 0.85), breakerMat);
    breaker.position.set(bx, 0.16, bz);
    breaker.rotation.y = rot;
    root.add(breaker);
  }

  for (const [px, pz, rot] of [
    [8.2, 18, 0.2],
    [82, 12, -0.15],
    [232, -132, 0],
    [-192, 152, 0.1],
  ]) {
    const barGroup = new THREE.Group();
    barGroup.position.set(px, 0.1, pz);
    barGroup.rotation.y = rot;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 0.14), policeBarrierMat);
    panel.position.y = 0.65;
    barGroup.add(panel);
    const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), poleMat);
    legL.position.set(-0.9, 0.45, 0);
    const legR = legL.clone();
    legR.position.x = 0.9;
    barGroup.add(legL, legR);
    root.add(barGroup);
  }

  for (const [sx, sz, rot] of [
    [189, 175, Math.PI / 2],
    [-228, -148, Math.PI / 2],
  ]) {
    const shelter = new THREE.Group();
    shelter.position.set(sx, 0.1, sz);
    shelter.rotation.y = rot;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.18, 2.4), metroRoofMat);
    roof.position.y = 2.75;
    const back = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.5, 0.14), concreteMat);
    back.position.set(0, 1.35, -1.0);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.45, 0.65), dividerMat);
    bench.position.set(0, 0.35, -0.45);
    shelter.add(roof, back, bench);
    root.add(shelter);
  }

  // 11B. Dense South Delhi Streetscape (Compound Walls, Bougainvillea Dividers, Roadside Stalls & Utility Cables)
  const wallCoords: Array<[number, number, number]> = [];
  const hedgeCoords: Array<[number, number, number]> = [];
  const flowerCoords: Array<[number, number]> = [];

  for (const r of ROADS) {
    if (r.id === 'haweli_driveway') continue;
    const isH = Math.abs(r.x2 - r.x1) >= Math.abs(r.z2 - r.z1);
    const len = isH ? Math.abs(r.x2 - r.x1) : Math.abs(r.z2 - r.z1);

    // Flowering bougainvillea shrubs along arterial road dividers
    if (r.hasDivider) {
      const steps = Math.floor(len / 9);
      for (let i = 1; i < steps; i++) {
        const t = i / steps;
        const hx = r.x1 + (r.x2 - r.x1) * t;
        const hz = r.z1 + (r.z2 - r.z1) * t;
        let nearCross = false;
        for (const node of INTERSECTIONS) {
          if (Math.hypot(hx - node.x, hz - node.z) < 16) {
            nearCross = true;
            break;
          }
        }
        if (!nearCross) {
          hedgeCoords.push([hx, hz, isH ? 0 : Math.PI / 2]);
          if (i % 2 === 0) flowerCoords.push([hx, hz]);
        }
      }
    }

    // Continuous Delhi-style compound walls + pillars lining footpaths outside buildings
    const wallSteps = Math.floor(len / 14);
    for (let i = 1; i < wallSteps; i++) {
      const t = i / wallSteps;
      const rx = r.x1 + (r.x2 - r.x1) * t;
      const rz = r.z1 + (r.z2 - r.z1) * t;
      for (const side of [-1, 1]) {
        const off = side * (r.width * 0.5 + 3.4);
        const wx = isH ? rx : rx + off;
        const wz = isH ? rz + off : rz;
        if (isPointOnRoad(wx, wz, 2.2)) continue;
        // Keep Hauz Khas Lakefront, Haweli/Khet entrance, & Bharat Fuel/Paan driveway open
        if (wx > -108 && wx < -52 && wz > -135 && wz < -75) continue;
        if (wx > -122 && wx < -70 && wz > 56 && wz < 136) continue;
        if (wx > 6 && wx < 38 && wz > 28 && wz < 48) continue;
        let hitsBuilding = false;
        for (const b of BUILDINGS) {
          const extraFront =
            b.style === 'cafe' || b.style === 'commercial' || b.style === 'vendor' || b.style === 'mall'
              ? 12.0
              : 2.2;
          if (
            Math.abs(wx - b.x) < b.w * 0.5 + extraFront &&
            Math.abs(wz - b.z) < b.d * 0.5 + extraFront
          ) {
            hitsBuilding = true;
            break;
          }
        }
        if (!hitsBuilding) {
          wallCoords.push([wx, wz, isH ? 0 : Math.PI / 2]);
        }
      }
    }
  }

  if (wallCoords.length > 0) {
    const compWallGeo = new THREE.BoxGeometry(10.5, 1.45, 0.34);
    const compPillarGeo = new THREE.BoxGeometry(0.58, 1.95, 0.58);
    const compWallMat = new THREE.MeshStandardMaterial({ color: 0xc4b299, roughness: 0.88 });
    const compTrimMat = new THREE.MeshStandardMaterial({ color: 0x7a3e29, roughness: 0.8 });
    const wallInst = new THREE.InstancedMesh(compWallGeo, compWallMat, wallCoords.length);
    const pillarInst = new THREE.InstancedMesh(compPillarGeo, compTrimMat, wallCoords.length);
    wallCoords.forEach(([wx, wz, rot], idx) => {
      dummy.position.set(wx, 0.72, wz);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      wallInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(wx + Math.cos(rot) * 5.2, 0.96, wz - Math.sin(rot) * 5.2);
      dummy.updateMatrix();
      pillarInst.setMatrixAt(idx, dummy.matrix);
    });
    wallInst.computeBoundingSphere();
    pillarInst.computeBoundingSphere();
    root.add(wallInst, pillarInst);
    disposableGeos.push(compWallGeo, compPillarGeo);
    disposableMats.push(compWallMat, compTrimMat);
  }

  if (hedgeCoords.length > 0) {
    const hedgeGeo = new THREE.BoxGeometry(6.8, 0.68, 0.72);
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x1e4620, roughness: 0.9 });
    const hedgeInst = new THREE.InstancedMesh(hedgeGeo, hedgeMat, hedgeCoords.length);
    hedgeCoords.forEach(([hx, hz, rot], idx) => {
      dummy.position.set(hx, 0.58, hz);
      dummy.rotation.set(0, rot, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      hedgeInst.setMatrixAt(idx, dummy.matrix);
    });
    hedgeInst.computeBoundingSphere();
    root.add(hedgeInst);
    disposableGeos.push(hedgeGeo);
    disposableMats.push(hedgeMat);

    if (flowerCoords.length > 0) {
      const flGeo = new THREE.DodecahedronGeometry(0.32, 0);
      const flMat = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.65 });
      const flInst = new THREE.InstancedMesh(flGeo, flMat, flowerCoords.length * 2);
      flowerCoords.forEach(([fx, fz], idx) => {
        dummy.position.set(fx - 1.2, 0.96, fz);
        dummy.rotation.set(0, idx, 0);
        dummy.scale.set(1.1, 0.85, 1.1);
        dummy.updateMatrix();
        flInst.setMatrixAt(idx * 2, dummy.matrix);

        dummy.position.set(fx + 1.2, 0.96, fz);
        dummy.updateMatrix();
        flInst.setMatrixAt(idx * 2 + 1, dummy.matrix);
      });
      flInst.computeBoundingSphere();
      root.add(flInst);
      disposableGeos.push(flGeo);
      disposableMats.push(flMat);
    }
  }

  // Roadside Terracotta Planters, Chai Crates & Utility Kiosks in active hubs (benglooru.com street feel)
  const potGeo = new THREE.CylinderGeometry(0.36, 0.24, 0.48, 8);
  const potMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
  const plantGeo = new THREE.SphereGeometry(0.46, 7, 6);
  const plantMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });
  const planterCoords: Array<[number, number]> = [
    [-12.5, -24], [12.5, -24], [-12.5, -12], [12.5, -12], [-12.5, 4], [12.5, 4],
    [-10, 38], [-16, 48], [218, -149], [254, -149], [208, 172], [-192, 198],
    [-103, 63], [-89, 63], [-104, 83], [-88, 83],
  ];
  const potInst = new THREE.InstancedMesh(potGeo, potMat, planterCoords.length);
  const plantInst = new THREE.InstancedMesh(plantGeo, plantMat, planterCoords.length);
  planterCoords.forEach(([px, pz], idx) => {
    dummy.position.set(px, 0.34, pz);
    dummy.rotation.set(0, idx, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    potInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(px, 0.8, pz);
    dummy.scale.set(1, 1.15, 1);
    dummy.updateMatrix();
    plantInst.setMatrixAt(idx, dummy.matrix);
  });
  potInst.computeBoundingSphere();
  plantInst.computeBoundingSphere();
  root.add(potInst, plantInst);
  disposableGeos.push(potGeo, plantGeo);
  disposableMats.push(potMat, plantMat);

  // 11C. CHOUDHARY JAT KI HAWELI (SAFEHOUSE) + KHET FARM BEHIND HAWELI + ANIMATED COW & HORSE
  const haweliGroup = new THREE.Group();
  root.add(haweliGroup);

  const courtyardMat = new THREE.MeshStandardMaterial({
    map: textures.cobblestone,
    normalMap: textures.cobblestoneNormal,
    color: 0xc8b8a4,
    roughness: 0.86,
  });
  const haweliWallMat = new THREE.MeshStandardMaterial({
    map: textures.sandstone,
    normalMap: textures.sandstoneNormal,
    color: 0xdac7b0,
    roughness: 0.86,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.88 });
  const thatchMat = new THREE.MeshStandardMaterial({ color: 0xb38d54, roughness: 0.94 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xe6950b, roughness: 0.28, metalness: 0.85 });
  const loamDryMat = new THREE.MeshStandardMaterial({ color: 0x482f1b, roughness: 0.96 });
  const loamWetMat = new THREE.MeshStandardMaterial({ color: 0x221409, roughness: 0.58 });
  const whitewashMat = new THREE.MeshStandardMaterial({ color: 0xdce2e8, roughness: 0.86 });
  disposableMats.push(
    courtyardMat,
    haweliWallMat,
    woodMat,
    thatchMat,
    brassMat,
    loamDryMat,
    loamWetMat,
    whitewashMat,
  );

  // Stone courtyard connecting driveway (z=64) to Khet behind Haweli (z=96)
  const courtyardFloor = new THREE.Mesh(new THREE.BoxGeometry(34, 0.14, 34), courtyardMat);
  courtyardFloor.position.set(-96, 0.03, 79);
  courtyardFloor.receiveShadow = !isSoftwareGl;
  haweliGroup.add(courtyardFloor);

  // Grand Haweli Toran Gate Archway at Driveway Entrance (-96, z=63.5)
  for (const gx of [-103.2, -88.8]) {
    const gatePillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.2, 1.4), sandstoneMat);
    gatePillar.position.set(gx, 2.6, 63.5);
    gatePillar.castShadow = !isSoftwareGl;
    haweliGroup.add(gatePillar);

    const chhatriCap = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.1, 4), brassMat);
    chhatriCap.rotation.y = Math.PI / 4;
    chhatriCap.position.set(gx, 5.75, 63.5);
    haweliGroup.add(chhatriCap);
  }
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 1.1), sandstoneMat);
  archBeam.position.set(-96, 4.9, 63.5);
  haweliGroup.add(archBeam);

  const haweliArchTex = createSignboardTexture(
    'CHAUDHARY JAT HAWELI · HR-26',
    '#2a160c',
    '#fbbf24',
    maxAnisotropy,
  );
  disposableTexs.push(haweliArchTex);
  const haweliArchSign = new THREE.Mesh(
    new THREE.PlaneGeometry(13.5, 1.25),
    new THREE.MeshBasicMaterial({ map: haweliArchTex }),
  );
  haweliArchSign.rotation.y = Math.PI;
  haweliArchSign.position.set(-96, 4.9, 62.9);
  haweliGroup.add(haweliArchSign);

  // Haweli & Khet Perimeter Compound Walls (leaving z=63.5 driveway gate & z=95 Khet passage open)
  const boundarySpecs: Array<[number, number, number, number, number]> = [
    [-120, 99, 0.9, 72, 2.4], // West perimeter wall along Haweli & Khet
    [-72, 99, 0.9, 72, 2.4], // East perimeter wall
    [-96, 135, 48.5, 0.9, 2.2], // South boundary wall behind Khet
    [-111.5, 63.5, 16, 0.8, 2.4], // North front flank Left
    [-80.5, 63.5, 16, 0.8, 2.4], // North front flank Right
  ];
  for (const [bx, bz, bw, bd, bh] of boundarySpecs) {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), haweliWallMat);
    wall.position.set(bx, bh * 0.5, bz);
    wall.castShadow = !isSoftwareGl;
    haweliGroup.add(wall);
  }

  // Shaded Tractor Chhappar Shed in East Courtyard (-88, 75)
  for (const [px, pz] of [
    [-91, 72],
    [-85, 72],
    [-91, 78],
    [-85, 78],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 8), woodMat);
    post.position.set(px, 1.8, pz);
    haweliGroup.add(post);
  }
  const shedRoof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.25, 7.2), thatchMat);
  shedRoof.position.set(-88, 3.65, 75);
  shedRoof.rotation.z = -0.08;
  shedRoof.castShadow = !isSoftwareGl;
  haweliGroup.add(shedRoof);

  // Veranda Charpai (Khatiya) & Haryanvi Hookah Baithak outside Main Haweli (-102, 76)
  const charpaiGroup = new THREE.Group();
  charpaiGroup.position.set(-102.5, 0, 76);
  const cotMatt = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 2.3), thatchMat);
  cotMatt.position.y = 0.52;
  charpaiGroup.add(cotMatt);
  for (const [lx, lz] of [
    [-0.62, -1.02],
    [0.62, -1.02],
    [-0.62, 1.02],
    [0.62, 1.02],
  ]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.52, 6), woodMat);
    leg.position.set(lx, 0.26, lz);
    charpaiGroup.add(leg);
  }
  const hookahBase = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 10), brassMat);
  hookahBase.position.set(1.15, 0.22, 0);
  const hookahStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.72, 8), brassMat);
  hookahStem.position.set(1.15, 0.65, 0);
  const chillum = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 0.14, 8), potMat);
  chillum.position.set(1.15, 1.04, 0);
  charpaiGroup.add(hookahBase, hookahStem, chillum);
  haweliGroup.add(charpaiGroup);

  // Glowing Golden Safehouse Marker Ring at Haweli Courtyard (-96, 74)
  const safeRingGeo = new THREE.RingGeometry(1.75, 2.2, 28);
  safeRingGeo.rotateX(-Math.PI / 2);
  const safeRingMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
  });
  const haweliSafeRing = new THREE.Mesh(safeRingGeo, safeRingMat);
  haweliSafeRing.position.set(-96, 0.14, 74);
  haweliGroup.add(haweliSafeRing);
  disposableGeos.push(safeRingGeo);
  disposableMats.push(safeRingMat);

  // Brick Tubewell Pump House & Irrigation Water Hauz overlooking Khet (-115, 97)
  const pumpHouse = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.6, 3.2), whitewashMat);
  pumpHouse.position.set(-115.5, 1.3, 97.5);
  const waterTankHauz = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.9, 2.6), sandstoneMat);
  waterTankHauz.position.set(-111.5, 0.45, 97.5);
  const waterSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 2.1),
    new THREE.MeshPhysicalMaterial({ color: 0x0ea5e9, roughness: 0.1, clearcoat: 1 }),
  );
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.position.set(-111.5, 0.92, 97.5);
  const pumpPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.2, 8), concreteMat);
  pumpPipe.rotation.z = Math.PI / 2;
  pumpPipe.position.set(-113.2, 1.35, 97.5);
  haweliGroup.add(pumpHouse, waterTankHauz, waterSurface, pumpPipe);

  // Lush Neem Shade Trees flanking Haweli Courtyard
  for (const [tx, tz] of [
    [-114, 67],
    [-77, 67],
    [-76, 94],
    [-116, 128],
    [-76, 128],
  ]) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 3.6, 7), trunkMat);
    tr.position.set(tx, 1.8, tz);
    const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(2.3, 1), plantMat);
    cr.position.set(tx, 4.4, tz);
    haweliGroup.add(tr, cr);
  }

  // Khet Base Ploughed Field Soil (Behind Haweli: z = 96..132, x = -114..-78)
  const khetW = KHET_BOUNDS.maxX - KHET_BOUNDS.minX + 6;
  const khetD = KHET_BOUNDS.maxZ - KHET_BOUNDS.minZ + 6;
  const khetBase = new THREE.Mesh(new THREE.BoxGeometry(khetW, 0.12, khetD), loamDryMat);
  khetBase.position.set(
    (KHET_BOUNDS.minX + KHET_BOUNDS.maxX) * 0.5,
    0.04,
    (KHET_BOUNDS.minZ + KHET_BOUNDS.maxZ) * 0.5,
  );
  khetBase.receiveShadow = !isSoftwareGl;
  haweliGroup.add(khetBase);

  // 12 Interactive Crop Plot Visual Slots (Populated dynamically with wheat_1..4.glb / corn_1..4.glb)
  interface FarmPlotSlot {
    soilMesh: THREE.Mesh;
    cropAnchor: THREE.Group;
    ripeRing: THREE.Mesh;
    visualKey: string;
    token: number;
  }
  const farmSlots = new Map<number, FarmPlotSlot>();
  const plotCols = [-108, -100, -92, -84];
  const plotRows = [104, 114, 124];
  let slotIdx = 0;
  for (const pz of plotRows) {
    for (const px of plotCols) {
      const slotGroup = new THREE.Group();
      slotGroup.position.set(px, 0, pz);

      // Raised soil plot bed + wooden irrigation bund frame
      const soilMesh = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 5.6), loamDryMat);
      soilMesh.position.y = 0.09;
      soilMesh.receiveShadow = !isSoftwareGl;
      slotGroup.add(soilMesh);

      for (const [fx, fz, fw, fd] of [
        [0, -2.9, 6.0, 0.24],
        [0, 2.9, 6.0, 0.24],
        [-2.9, 0, 0.24, 6.0],
        [2.9, 0, 0.24, 6.0],
      ]) {
        const bund = new THREE.Mesh(new THREE.BoxGeometry(fw, 0.26, fd), woodMat);
        bund.position.set(fx, 0.13, fz);
        slotGroup.add(bund);
      }

      const ripeRing = new THREE.Mesh(
        new THREE.RingGeometry(2.5, 2.75, 4),
        new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
        }),
      );
      ripeRing.rotation.x = -Math.PI / 2;
      ripeRing.rotation.z = Math.PI / 4;
      ripeRing.position.y = 0.21;
      ripeRing.visible = false;
      slotGroup.add(ripeRing);

      const cropAnchor = new THREE.Group();
      cropAnchor.position.y = 0.18;
      slotGroup.add(cropAnchor);

      haweliGroup.add(slotGroup);
      farmSlots.set(slotIdx, {
        soilMesh,
        cropAnchor,
        ripeRing,
        visualKey: '',
        token: 0,
      });
      slotIdx++;
    }
  }

  const syncFarmVisuals = (plots: FarmPlotState[]) => {
    for (const plot of plots) {
      const slot = farmSlots.get(plot.id);
      if (!slot) continue;
      slot.soilMesh.material = plot.watered ? loamWetMat : loamDryMat;
      slot.ripeRing.visible = Boolean(plot.crop && plot.stage >= 4);

      const desiredKey = plot.crop && plot.stage > 0 ? `${plot.crop}_${plot.stage}` : 'empty';
      if (slot.visualKey === desiredKey) continue;

      slot.visualKey = desiredKey;
      slot.token++;
      const myToken = slot.token;
      slot.cropAnchor.clear();

      if (desiredKey === 'empty') continue;

      const url = `/models/farm/${desiredKey}.glb`;
      const targetHeight =
        plot.crop === 'corn' ? 0.55 + plot.stage * 0.45 : 0.38 + plot.stage * 0.28;

      void instantiateStaticPropGlb(url, targetHeight, !isSoftwareGl)
        .then((sampleMesh) => {
          if (slot.token !== myToken) return;
          const offsets: Array<[number, number, number]> = [
            [-1.4, -1.4, 0.2],
            [0, -1.4, 1.4],
            [1.4, -1.4, 2.6],
            [-1.4, 0, 0.8],
            [0, 0, 2.1],
            [1.4, 0, 0.4],
            [-1.4, 1.4, 1.9],
            [0, 1.4, 3.0],
            [1.4, 1.4, 1.1],
          ];
          for (const [ox, oz, rotY] of offsets) {
            const clump = sampleMesh.clone(true);
            clump.position.set(ox, 0, oz);
            clump.rotation.y = rotY;
            slot.cropAnchor.add(clump);
          }
        })
        .catch(() => {
          // Non-fatal fallback if offline
        });
    }
  };

  // Live Animated Cow & Horse in Jat Ki Haweli Paddock
  // Golden-hour rural details inspired by attached reference: mud/thatch hut, organic bhoosa haystack, reflective puddle & cart wheel
  const mudWallMat = new THREE.MeshStandardMaterial({
    map: textures.sandstone,
    color: 0xb8966f,
    roughness: 0.96,
  });
  const hayMat = new THREE.MeshStandardMaterial({
    map: textures.sandstone,
    color: 0xc29e58,
    roughness: 0.96,
  });
  const puddleMat = new THREE.MeshPhysicalMaterial({
    color: 0x5c8ea6,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 0.95,
    clearcoatRoughness: 0.06,
  });
  disposableMats.push(mudWallMat, hayMat, puddleMat);

  // Move mud/thatch hut clear of the Haweli brick wall corner into the open Khet yard edge
  const hutGroup = new THREE.Group();
  hutGroup.position.set(-109.2, 0, 91.8);
  hutGroup.rotation.y = 0.25;
  const hutBody = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.25, 3.3), mudWallMat);
  hutBody.position.y = 1.12;
  hutBody.castShadow = !isSoftwareGl;
  const hutRoof = new THREE.Mesh(new THREE.ConeGeometry(3.25, 1.4, 4), thatchMat);
  hutRoof.position.y = 2.92;
  hutRoof.rotation.y = Math.PI / 4;
  hutRoof.castShadow = !isSoftwareGl;
  const hutWin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.16), sharedPergolaMat);
  hutWin.position.set(0, 1.22, 1.66);
  hutGroup.add(hutBody, hutRoof, hutWin);
  haweliGroup.add(hutGroup);

  // Organic beehive-shaped Haryanvi bhoosa haystack (LatheGeometry + wooden center pole)
  const hayProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.42, 0.0),
    new THREE.Vector2(1.52, 0.38),
    new THREE.Vector2(1.38, 0.85),
    new THREE.Vector2(1.12, 1.32),
    new THREE.Vector2(0.76, 1.72),
    new THREE.Vector2(0.36, 1.98),
    new THREE.Vector2(0.0, 2.08),
  ];
  const hayGeo = new THREE.LatheGeometry(hayProfile, 14);
  disposableGeos.push(hayGeo);
  const hayStack = new THREE.Mesh(hayGeo, hayMat);
  hayStack.position.set(-97.5, 0.06, 92.8);
  hayStack.castShadow = !isSoftwareGl;
  const hayPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.55, 6), woodMat);
  hayPole.position.set(-97.5, 1.28, 92.8);

  const puddle = new THREE.Mesh(new THREE.CircleGeometry(2.3, 18), puddleMat);
  puddle.rotation.x = -Math.PI / 2;
  puddle.scale.set(1.22, 0.78, 1);
  puddle.position.set(-102.2, 0.12, 92.5);
  const cartWheel = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.06, 6, 12), woodMat);
  cartWheel.position.set(-101.8, 0.68, 90.6);
  cartWheel.rotation.y = 0.45;
  const cartAxle = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.5), woodMat);
  cartAxle.position.set(-102.6, 0.74, 90.7);
  cartAxle.rotation.z = -0.18;
  haweliGroup.add(hayStack, hayPole, puddle, cartWheel, cartAxle);

  const worldMixers: THREE.AnimationMixer[] = [];
  void instantiateAnimatedAnimalGlb(
    '/models/farm/cow.glb',
    1.55,
    /Eating|Idle/i,
    !isSoftwareGl,
  )
    .then(({ group, mixer }) => {
      group.position.set(-86, 0.1, 89);
      group.rotation.y = -Math.PI * 0.65;
      haweliGroup.add(group);
      if (mixer) worldMixers.push(mixer);
    })
    .catch(() => {});

  // (Static Haweli horse moved to engine.ts as a live RIDEABLE Ghodi!)
  const ncrLandmarks = buildNcrLandmarksAndInfill(isSoftwareGl, textures);
  root.add(ncrLandmarks.group);

  // 11D. NKB Street Realism: Wooden Fruit Thelas, Blue Water Drums, Red LPG Stove & Roaming Street Cows!
  const clutterGroup = new THREE.Group();
  root.add(clutterGroup);
  const blueDrumMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42 });
  const lpgRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.36, metalness: 0.35 });
  const bananaMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.68 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.72 });
  const cartUmbMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.75 });
  const trashMat = new THREE.MeshStandardMaterial({ color: 0xc2b6a3, roughness: 0.96 });
  disposableMats.push(blueDrumMat, lpgRedMat, bananaMat, orangeMat, cartUmbMat, trashMat);

  const addFruitThela = (tx: number, tz: number, rotY = 0) => {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0.1, tz);
    tGroup.rotation.y = rotY;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 1.35), woodMat);
    deck.position.y = 0.92;
    deck.castShadow = false;
    tGroup.add(deck);
    for (const [lx, lz] of [[-1.0, -0.56], [1.0, -0.56], [-1.0, 0.56], [1.0, 0.56]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), woodMat);
      leg.position.set(lx, 0.45, lz);
      tGroup.add(leg);
    }
    for (const wx of [-0.65, 0.65]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 12), tankMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.32, 0.72);
      tGroup.add(w);
    }
    const bananas = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.28, 0.75), bananaMat);
    bananas.position.set(-0.52, 1.12, 0);
    const oranges = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.26, 0.75), orangeMat);
    oranges.position.set(0.48, 1.11, 0);
    const umbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.65, 6), poleMat);
    umbPole.position.set(0, 1.8, 0);
    const umbTop = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.52, 8), cartUmbMat);
    umbTop.position.set(0, 2.58, 0);
    tGroup.add(bananas, oranges, umbPole, umbTop);
    clutterGroup.add(tGroup);
  };

  for (const [tx, tz, ry] of [
    [9.4, 2.5, -0.2],
    [-9.5, -18, 0.35],
    [9.8, -28, -0.15],
    [152, -571, 0.1],
    [186, -570, -0.25],
    [-208, 198, 0.4],
  ]) {
    addFruitThela(tx, tz, ry);
  }

  // Blue plastic water drums + Red LPG cylinder + black kadhai/tandoor stove near storefronts
  for (const [dx, dz] of [
    [11.2, 4.2],
    [11.4, -29.5],
    [-11.2, -16.8],
    [154.5, -571.5],
    [188.5, -571],
  ]) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.92, 10), blueDrumMat);
    drum.position.set(dx, 0.56, dz);
    drum.castShadow = !isSoftwareGl;
    clutterGroup.add(drum);
  }
  for (const [gx, gz] of [
    [10.2, 8.8],
    [-11.4, -5.2],
    [164, -568],
  ]) {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.65, 10), lpgRedMat);
    cyl.position.set(gx, 0.42, gz);
    const kadhai = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.38, 0.65, 10), tankMat);
    kadhai.position.set(gx + 0.72, 0.45, gz);
    clutterGroup.add(cyl, kadhai);
  }

  // Subtle scattered roadside debris / sack piles (matches authentic street clutter in reference)
  for (const [px, pz] of [
    [-7.8, -12],
    [8.2, -19],
    [174, -572],
    [-196, 184],
  ]) {
    for (let s = 0; s < 3; s++) {
      const sack = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32 + s * 0.06, 0), s === 0 ? trashMat : parapetMat);
      sack.scale.set(1.2, 0.58, 1.0);
      sack.position.set(px + (s - 1) * 0.45, 0.24, pz + (s % 2) * 0.28);
      clutterGroup.add(sack);
    }
  }

  // Roaming Indian Street Cows (right beside curbs in Hauz Khas, Chandni Chowk & Mehrauli!)
  const streetCowCoords: Array<[number, number, number]> = [
    [-7.4, 15.2, Math.PI * 0.55],
    [168, -571.5, -Math.PI * 0.48],
    [-192.5, 195, Math.PI * 0.35],
  ];
  for (const [cx, cz, ry] of streetCowCoords) {
    void instantiateAnimatedAnimalGlb(
      '/models/farm/cow.glb',
      1.52,
      /Idle|Eating/i,
      !isSoftwareGl,
    )
      .then(({ group, mixer }) => {
        group.position.set(cx, 0.1, cz);
        group.rotation.y = ry;
        clutterGroup.add(group);
        if (mixer) worldMixers.push(mixer);
      })
      .catch(() => {});
  }

  let ncrElapsed = 0;
  const updateWorldAnimations = (dt: number) => {
    ncrElapsed += dt;
    for (const m of worldMixers) {
      m.update(dt);
    }
    ncrLandmarks.update(dt, ncrElapsed);
  };

  // 12. Night Sky Starfield
  const starCount = 520;
  const starPositions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.44;
    const r = 680;
    starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPositions[i * 3 + 1] = r * Math.cos(phi) + 40;
    starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xeef4ff,
    size: 2.9,
    transparent: true,
    opacity: 0.95,
    fog: false,
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  starPoints.frustumCulled = false;
  root.add(starPoints);

  // 13. Twin-Cone Additive Vehicle Headlight Ground Projection
  const hlPoolGeo = new THREE.PlaneGeometry(8.5, 22);
  hlPoolGeo.rotateX(-Math.PI / 2);
  const hlPoolMat = new THREE.MeshBasicMaterial({
    map: textures.headlightBeam,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const headlightPool = new THREE.Mesh(hlPoolGeo, hlPoolMat);
  headlightPool.visible = false;
  root.add(headlightPool);

  // 14. Pooled Vehicle Tire Dust / Rain Spray Particles
  const dustCount = 48;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustLives = new Float32Array(dustCount);
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xd6cfc2,
    size: 0.7,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.frustumCulled = false;
  root.add(dustPoints);
  let dustCursor = 0;

  // 15. Rain Particle System
  const rainCount = 900;
  const rainPositions = new Float32Array(rainCount * 3);
  const rainVelocities = new Float32Array(rainCount);
  for (let i = 0; i < rainCount; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 90;
    rainPositions[i * 3 + 1] = Math.random() * 35;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
    rainVelocities[i] = 24 + Math.random() * 10;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0xcbd5e1,
    size: 0.26,
    transparent: true,
    opacity: 0.65,
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  rainPoints.visible = false;
  rainPoints.frustumCulled = false;
  root.add(rainPoints);

  const sunVec = new THREE.Vector3();
  const nightSkyFog = new THREE.Color(0x0d172c);
  const duskSkyFog = new THREE.Color(0xdc8d52);
  const daySkyFog = new THREE.Color(0xbfd0e2);
  const rainSkyFog = new THREE.Color(0x52606e);
  const skyTowerDay = new THREE.Color(0x8a7d6d);
  const skyTowerNight = new THREE.Color(0x162032);
  const lakeDayColor = new THREE.Color(0x185c6b);
  const lakeNightColor = new THREE.Color(0x0c3442);
  const _fogTarget = new THREE.Color();

  const updateEnvironment = (
    timeOfDay: number,
    weather: WeatherType,
    playerX: number,
    playerZ: number,
    dt: number,
    elapsed: number,
  ) => {
    const isRain = weather === 'rain';
    lakeUniforms.uTime.value = elapsed;

    const sunProgress = ((timeOfDay - 6) / 12) * Math.PI;
    const elevationDeg = Math.sin(sunProgress) * 65;
    const phi = THREE.MathUtils.degToRad(90 - Math.max(-8, elevationDeg));
    const theta = THREE.MathUtils.degToRad(138);
    sunVec.setFromSphericalCoords(1, phi, theta);

    const daylight = THREE.MathUtils.clamp((elevationDeg + 6) / 36, 0, 1);
    const duskBand = THREE.MathUtils.clamp(1 - Math.abs(elevationDeg - 4) / 12, 0, 1);
    const nightFactor = THREE.MathUtils.clamp(1 - daylight * 1.18, 0, 1);

    // Physical Rayleigh/Mie Sky update (deep azure day sky; seamless midnight indigo sky at night)
    sky.visible = nightFactor < 0.94;
    const skyUniforms = sky.material.uniforms;
    skyUniforms['sunPosition'].value.copy(sunVec);
    skyUniforms['turbidity'].value = isRain ? 8.5 : 2.2 + duskBand * 3.8;
    skyUniforms['rayleigh'].value = isRain ? 0.45 : 0.65 + duskBand * 1.15 - nightFactor * 0.45;
    skyUniforms['mieCoefficient'].value = isRain ? 0.008 : 0.0028 + duskBand * 0.003;
    skyUniforms['mieDirectionalG'].value = 0.78;

    const snapX = Math.round(playerX / 2) * 2;
    const snapZ = Math.round(playerZ / 2) * 2;
    sunLight.position.set(
      snapX + sunVec.x * 115,
      Math.max(24, sunVec.y * 125),
      snapZ + sunVec.z * 115,
    );
    sunLight.target.position.set(snapX, 0, snapZ);
    sunLight.target.updateMatrixWorld();

    sunLight.intensity = (isRain ? 1.05 : 2.85) * Math.max(0.14, daylight);
    sunLight.color.setRGB(
      nightFactor > 0.6 ? 0.55 : 1.0,
      nightFactor > 0.6 ? 0.68 : 0.84 + 0.12 * daylight - 0.1 * duskBand,
      nightFactor > 0.6 ? 0.92 : 0.64 + 0.22 * daylight - 0.14 * duskBand,
    );

    hemiLight.intensity = isRain ? 0.54 : 0.28 + 0.34 * daylight;
    hemiLight.color.setHex(nightFactor > 0.5 ? 0x2a4578 : 0x90c4f8);

    _fogTarget.copy(nightSkyFog).lerp(daySkyFog, daylight).lerp(duskSkyFog, duskBand * 0.48);
    if (isRain) {
      _fogTarget.lerp(rainSkyFog, 0.82);
    }

    if (scene.fog instanceof THREE.Fog) {
      scene.fog.color.copy(_fogTarget);
      scene.fog.near = isRain ? 100 : 280 - nightFactor * 70;
      scene.fog.far = isRain ? 400 : 980 - nightFactor * 260;
    }
    scene.background = _fogTarget;

    // Strong crisp sky/horizon environment reflections so metallic car paint & glass gleam!
    scene.environmentIntensity = isRain ? 0.88 : 0.38 + 0.78 * daylight;

    lakeMat.color.copy(lakeNightColor).lerp(lakeDayColor, daylight);

    // Wet road puddles ONLY during Monsoon Rain; subtle sunlit aggregate sheen in daylight
    if (isRain !== lastRainState) {
      lastRainState = isRain;
      roadMaterial.roughnessMap = isRain ? textures.asphaltPuddles : null;
      roadMaterial.needsUpdate = true;
    }
    roadMaterial.roughness = isRain ? 0.14 : 0.76 + daylight * 0.06;
    roadMaterial.metalness = isRain ? 0.48 : 0.06 + nightFactor * 0.08;
    cobbleMaterial.roughness = isRain ? 0.22 : 0.8 + daylight * 0.06;

    // Daylight = crisp architectural walls & dark glass (zero yellow/orange glow)
    // Night = warm apartment windows, streetlamps, storefront accents & fairy lights turn on
    const nightOrRain = isRain ? Math.max(0.55, nightFactor) : nightFactor;
    const cityGlow = Math.max(0, nightOrRain * 1.15 - 0.15);
    for (const m of dynamicBuildingEmissiveMats) {
      m.emissiveIntensity = cityGlow;
    }
    skyTowerMat.color.copy(skyTowerNight).lerp(skyTowerDay, daylight);
    skyTowerMat.emissiveIntensity = nightFactor * 0.9;

    const lampStrength = isRain || daylight < 0.38 ? 1 : 0;
    lampBulbMat.emissiveIntensity = lampStrength ? 1.85 : 0.0;
    poolMat.opacity = lampStrength ? 0.55 * Math.max(0.35, nightFactor + duskBand * 0.4) : 0.0;
    festoonBulbMat.emissiveIntensity = lampStrength ? 1.9 : 0.0;
    for (const item of nightAccentMats) {
      item.mat.emissiveIntensity = lampStrength ? item.nightIntensity : 0.0;
    }

    hkvLightA.intensity = lampStrength ? 20 : 0;
    hkvLightB.intensity = lampStrength ? 16 : 0;
    qutubLight.intensity = lampStrength ? 32 : 0;
    playerAreaLight.intensity = lampStrength ? 8 : 0;
    playerAreaLight.position.set(playerX, 3.8, playerZ);

    starMat.opacity = isRain ? 0 : Math.max(0, (0.32 - daylight) * 2.2);
    starPoints.position.set(playerX, 0, playerZ);

    metroTrainGroup.position.z = Math.sin(elapsed * 0.09) * 210;

    const phase = Math.floor(elapsed / 7) % 2;
    for (const sig of signalUnits) {
      sig.nsRed.emissiveIntensity = phase === 0 ? 0.1 : 1.7;
      sig.nsGreen.emissiveIntensity = phase === 0 ? 1.7 : 0.1;
      sig.ewRed.emissiveIntensity = phase === 1 ? 0.1 : 1.7;
      sig.ewGreen.emissiveIntensity = phase === 1 ? 1.7 : 0.1;
    }

    rainPoints.visible = isRain;
    if (isRain) {
      rainPoints.position.set(playerX, 0, playerZ);
      const posAttr = rainPoints.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < rainCount; i++) {
        let y = arr[i * 3 + 1] - rainVelocities[i] * dt;
        if (y < 0) y = 32 + Math.random() * 6;
        arr[i * 3 + 1] = y;
      }
      posAttr.needsUpdate = true;
    }
  };

  let lastGpsRef: Array<{ x: number; z: number }> | null = null;
  const updateMissionVisuals = (
    targetX: number | null,
    targetZ: number | null,
    gpsPath: Array<{ x: number; z: number }>,
    elapsed: number,
  ) => {
    if (targetX !== null && targetZ !== null) {
      missionBeacon.visible = true;
      missionBeacon.position.set(targetX, 0, targetZ);
      const pulse = 1 + Math.sin(elapsed * 4.5) * 0.16;
      missionRing.scale.set(pulse, pulse, 1);
    } else {
      missionBeacon.visible = false;
    }

    if (gpsPath.length >= 2) {
      // Only upload GPU vertex buffer & recompute bounds when the GPS path actually changed (not 60x/sec!)
      if (gpsPath !== lastGpsRef) {
        lastGpsRef = gpsPath;
        const count = Math.min(maxGpsPoints, gpsPath.length);
        const posAttr = gpsLine.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < count; i++) {
          const py = getGroundHeightAt(gpsPath[i].x, gpsPath[i].z);
          posAttr.setXYZ(i, gpsPath[i].x, py + 0.38, gpsPath[i].z);
        }
        posAttr.needsUpdate = true;
        gpsLine.geometry.setDrawRange(0, count);
        gpsLine.geometry.computeBoundingSphere();
      }
      gpsLine.visible = true;
    } else {
      lastGpsRef = null;
      gpsLine.visible = false;
    }
  };

  const updateVehicleEffects = (
    inVehicle: boolean,
    vx: number,
    vz: number,
    heading: number,
    speed: number,
    isNightOrRain: boolean,
    isRain: boolean,
    dt: number,
  ) => {
    headlightPool.visible = inVehicle && isNightOrRain;
    if (headlightPool.visible) {
      const fwdX = -Math.sin(heading);
      const fwdZ = -Math.cos(heading);
      headlightPool.position.set(vx + fwdX * 12.5, 0.16, vz + fwdZ * 12.5);
      headlightPool.rotation.y = heading;
      playerAreaLight.position.set(vx + fwdX * 6, 2.2, vz + fwdZ * 6);
      playerAreaLight.intensity = 14;
    }

    dustMat.color.setHex(isRain ? 0xcbd5e1 : 0xb8a995);
    if (inVehicle && Math.abs(speed) > 7) {
      const backX = Math.sin(heading);
      const backZ = Math.cos(heading);
      dustPositions[dustCursor * 3] = vx + backX * 2.1 + (Math.random() - 0.5) * 1.4;
      dustPositions[dustCursor * 3 + 1] = 0.25 + Math.random() * 0.2;
      dustPositions[dustCursor * 3 + 2] = vz + backZ * 2.1 + (Math.random() - 0.5) * 1.4;
      dustLives[dustCursor] = 0.55;
      dustCursor = (dustCursor + 1) % dustCount;
    }

    let anyDustAlive = false;
    for (let i = 0; i < dustCount; i++) {
      if (dustLives[i] > 0) {
        dustLives[i] -= dt;
        dustPositions[i * 3 + 1] += dt * 0.8;
        anyDustAlive = true;
      } else if (dustPositions[i * 3 + 1] !== -20) {
        dustPositions[i * 3 + 1] = -20;
        anyDustAlive = true;
      }
    }
    if (anyDustAlive) {
      (dustGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
  };

  const getSignalStateAt = (_x: number, _z: number, elapsed: number) => {
    return Math.floor(elapsed / 7) % 2 === 0 ? 'ns_green' : 'ew_green';
  };

  const dispose = () => {
    sky.geometry.dispose();
    sky.material.dispose();
    disposableGeos.forEach((g) => g.dispose());
    disposableMats.forEach((m) => m.dispose());
    disposableTexs.forEach((t) => t.dispose());
    rainGeo.dispose();
    rainMat.dispose();
    starGeo.dispose();
    starMat.dispose();
    hlPoolGeo.dispose();
    hlPoolMat.dispose();
    dustGeo.dispose();
    dustMat.dispose();
    gpsGeo.dispose();
    gpsMat.dispose();
    beamGeo.dispose();
    beamMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
    ncrLandmarks.dispose();
  };

  return {
    root,
    raycastObstacles,
    sky,
    sunLight,
    hemiLight,
    roadMaterial,
    lampBulbMat,
    metroTrainGroup,
    signalUnits,
    missionBeacon,
    missionRing,
    gpsLine,
    rainPoints,
    rainVelocities,
    starPoints,
    headlightPool,
    updateEnvironment,
    updateVehicleEffects,
    updateMissionVisuals,
    syncFarmVisuals,
    updateWorldAnimations,
    triggerHookahSmoke: ncrLandmarks.triggerHookahSmoke,
    triggerTrainSteam: ncrLandmarks.triggerTrainSteam,
    getSignalStateAt,
    dispose,
  };
}
