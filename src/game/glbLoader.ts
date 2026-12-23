import * as THREE from 'three';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

let sharedLoader: GLTFLoader | null = null;
const gltfCache = new Map<string, Promise<GLTF>>();

function getGltfLoader(): GLTFLoader {
  if (!sharedLoader) {
    const loader = new GLTFLoader();
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    loader.setDRACOLoader(draco);
    sharedLoader = loader;
  }
  return sharedLoader;
}

export function loadGlbAssetCached(url: string): Promise<GLTF> {
  const existing = gltfCache.get(url);
  if (existing) return existing;
  const p = getGltfLoader().loadAsync(url).catch((err) => {
    gltfCache.delete(url);
    throw err;
  });
  gltfCache.set(url, p);
  return p;
}

export interface NormalizedGlbResult {
  group: THREE.Group;
  mixer: THREE.AnimationMixer | null;
}

export async function loadAndNormalizeGlb(
  source: File | string,
  targetSize: { width: number; height: number; length: number },
  castShadow = true,
): Promise<NormalizedGlbResult> {
  const loader = getGltfLoader();
  let url: string;
  let shouldRevoke = false;

  if (typeof source === 'string') {
    url = source;
  } else {
    url = URL.createObjectURL(source);
    shouldRevoke = true;
  }

  try {
    const gltf = typeof source === 'string' ? await loadGlbAssetCached(url) : await loader.loadAsync(url);
    const root = new THREE.Group();
    const model = typeof source === 'string' ? SkeletonUtils.clone(gltf.scene) : gltf.scene;

    model.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        mesh.castShadow = castShadow;
        mesh.receiveShadow = true;
      }
    });

    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);

    const scaleX = targetSize.width / Math.max(0.001, size.x);
    const scaleY = targetSize.height / Math.max(0.001, size.y);
    const scaleZ = targetSize.length / Math.max(0.001, size.z);
    const uniformScale = Math.min(scaleX, scaleY, scaleZ);

    model.scale.setScalar(uniformScale);
    model.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(model);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);

    model.position.x -= scaledCenter.x;
    model.position.z -= scaledCenter.z;
    model.position.y -= scaledBox.min.y;

    root.add(model);

    let mixer: THREE.AnimationMixer | null = null;
    if (gltf.animations && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(model);
      mixer.clipAction(gltf.animations[0]).play();
    }

    return { group: root, mixer };
  } finally {
    if (shouldRevoke) {
      URL.revokeObjectURL(url);
    }
  }
}

interface BoneRigBinding {
  bone: THREE.Object3D;
  restQuat: THREE.Quaternion;
  swingAxis: THREE.Vector3;
  rollAxis: THREE.Vector3;
}

export interface RealNpcVisual {
  root: THREE.Group;
  updatePose: (speed: number, walkPhase: number, timeSec: number) => void;
}

const _qA = new THREE.Quaternion();
const _qB = new THREE.Quaternion();

/**
 * Loads and clones a rigged Quaternius human GLB, scales it to 1.74m,
 * rotates +Z forward to -Z forward if needed, and binds exact local swing axes
 * computed from the bone world quaternions so arms & legs swing naturally.
 */
export async function instantiateRealNpcGlb(
  url: string,
  targetHeight = 1.74,
  castShadow = true,
  shirtTintHex?: number,
  matFilter: RegExp = /Purple|LightBlue|LightBrown|White|LimeGreen/i,
): Promise<RealNpcVisual> {
  const gltf = await loadGlbAssetCached(url);
  const root = new THREE.Group();
  const model = SkeletonUtils.clone(gltf.scene);

  // Quaternius modular_men/women face +Z; rotate Y by PI so forward is -Z matching our engine
  model.rotation.y = Math.PI;
  model.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      if (shirtTintHex !== undefined && mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        let changed = false;
        const mapped = mats.map((m) => {
          const std = m as THREE.MeshStandardMaterial;
          if (matFilter.test(std.name)) {
            changed = true;
            const c = std.clone();
            c.color.setHex(shirtTintHex);
            return c;
          }
          return m;
        });
        if (changed) {
          mesh.material = Array.isArray(mesh.material) ? mapped : mapped[0];
        }
      }
    }
  });

  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);
  const sc = targetHeight / Math.max(0.001, size.y);
  model.scale.setScalar(sc);
  model.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(model);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  model.position.x -= scaledCenter.x;
  model.position.z -= scaledCenter.z;
  model.position.y -= scaledBox.min.y;
  model.updateMatrixWorld(true);
  root.add(model);

  let primarySkel: THREE.Skeleton | null = null;
  model.traverse((child) => {
    if ((child as THREE.SkinnedMesh).isSkinnedMesh && !primarySkel) {
      primarySkel = (child as THREE.SkinnedMesh).skeleton;
    }
  });

  const getBone = (name: string): THREE.Object3D | undefined => {
    const candidates = [name, name.replace(/\./g, ''), name.replace(/\./g, '_')];
    for (const c of candidates) {
      const fromSkel = primarySkel?.getBoneByName(c);
      if (fromSkel) return fromSkel;
      const fromNode = model.getObjectByName(c);
      if (fromNode) return fromNode;
    }
    return undefined;
  };

  const rootRight = new THREE.Vector3(1, 0, 0);
  const rootFwd = new THREE.Vector3(0, 0, -1);
  const bindBone = (name: string): BoneRigBinding | null => {
    const bone = getBone(name);
    if (!bone) return null;
    const wq = new THREE.Quaternion();
    bone.getWorldQuaternion(wq);
    const inv = wq.clone().invert();
    return {
      bone,
      restQuat: bone.quaternion.clone(),
      swingAxis: rootRight.clone().applyQuaternion(inv).normalize(),
      rollAxis: rootFwd.clone().applyQuaternion(inv).normalize(),
    };
  };

  const computeDropBinding = (
    upper: BoneRigBinding | null,
    lower: THREE.Object3D | undefined,
    fallbackSign: number,
  ): { axis: THREE.Vector3; angle: number } | null => {
    if (!upper) return null;
    if (lower) {
      const pA = new THREE.Vector3();
      const pB = new THREE.Vector3();
      upper.bone.getWorldPosition(pA);
      lower.getWorldPosition(pB);
      const dir = pB.sub(pA);
      if (dir.lengthSq() > 1e-6) {
        dir.normalize();
        const down = new THREE.Vector3(0, -1, 0);
        const worldAxis = new THREE.Vector3().crossVectors(dir, down);
        if (worldAxis.lengthSq() > 1e-6) {
          worldAxis.normalize();
          const wq = new THREE.Quaternion();
          upper.bone.getWorldQuaternion(wq);
          const localAxis = worldAxis.applyQuaternion(wq.invert()).normalize();
          const fullAngle = Math.acos(THREE.MathUtils.clamp(dir.dot(down), -1, 1));
          return { axis: localAxis, angle: Math.max(0, fullAngle - 0.14) };
        }
      }
    }
    return { axis: upper.rollAxis, angle: fallbackSign * 1.28 };
  };

  const upperArmL = bindBone('UpperArmL');
  const upperArmR = bindBone('UpperArmR');
  const lowerArmL = bindBone('LowerArmL');
  const lowerArmR = bindBone('LowerArmR');
  const upperLegL = bindBone('UpperLegL');
  const upperLegR = bindBone('UpperLegR');
  const lowerLegL = bindBone('LowerLegL');
  const lowerLegR = bindBone('LowerLegR');
  const torso = bindBone('Torso');

  const dropL = computeDropBinding(upperArmL, lowerArmL?.bone, -1);
  const dropR = computeDropBinding(upperArmR, lowerArmR?.bone, 1);

  const updatePose = (speed: number, walkPhase: number, timeSec: number) => {
    const walkAmp = Math.min(1, speed / 2.2);
    const stride = Math.sin(walkPhase) * walkAmp;
    const idleBreath = Math.sin(timeSec * 2.1) * 0.02;

    if (upperArmL && dropL) {
      _qA.setFromAxisAngle(dropL.axis, dropL.angle);
      _qB.setFromAxisAngle(upperArmL.swingAxis, -stride * 0.44 + idleBreath);
      upperArmL.bone.quaternion.copy(upperArmL.restQuat).multiply(_qB).multiply(_qA);
    }
    if (upperArmR && dropR) {
      _qA.setFromAxisAngle(dropR.axis, dropR.angle);
      _qB.setFromAxisAngle(upperArmR.swingAxis, stride * 0.44 - idleBreath);
      upperArmR.bone.quaternion.copy(upperArmR.restQuat).multiply(_qB).multiply(_qA);
    }
    if (lowerArmL) {
      const bend = 0.16 + Math.max(0, -stride) * 0.24;
      _qA.setFromAxisAngle(lowerArmL.swingAxis, bend);
      lowerArmL.bone.quaternion.copy(lowerArmL.restQuat).multiply(_qA);
    }
    if (lowerArmR) {
      const bend = 0.16 + Math.max(0, stride) * 0.24;
      _qA.setFromAxisAngle(lowerArmR.swingAxis, bend);
      lowerArmR.bone.quaternion.copy(lowerArmR.restQuat).multiply(_qA);
    }
    if (upperLegL) {
      _qA.setFromAxisAngle(upperLegL.swingAxis, stride * 0.5);
      upperLegL.bone.quaternion.copy(upperLegL.restQuat).multiply(_qA);
    }
    if (upperLegR) {
      _qA.setFromAxisAngle(upperLegR.swingAxis, -stride * 0.5);
      upperLegR.bone.quaternion.copy(upperLegR.restQuat).multiply(_qA);
    }
    if (lowerLegL) {
      const kneeL = Math.max(0, Math.sin(walkPhase + 0.4)) * 0.42 * walkAmp;
      _qA.setFromAxisAngle(lowerLegL.swingAxis, -kneeL);
      lowerLegL.bone.quaternion.copy(lowerLegL.restQuat).multiply(_qA);
    }
    if (lowerLegR) {
      const kneeR = Math.max(0, -Math.sin(walkPhase + 0.4)) * 0.42 * walkAmp;
      _qA.setFromAxisAngle(lowerLegR.swingAxis, -kneeR);
      lowerLegR.bone.quaternion.copy(lowerLegR.restQuat).multiply(_qA);
    }
    if (torso) {
      _qA.setFromAxisAngle(torso.rollAxis, stride * 0.035);
      torso.bone.quaternion.copy(torso.restQuat).multiply(_qA);
    }
  };

  // Apply relaxed initial pose immediately so frame 0 never shows T-pose
  updatePose(0, 0, 0);

  return { root, updatePose };
}

export interface RealVehicleGlbResult {
  root: THREE.Group;
  wheels: THREE.Object3D[];
  frontSteerPivots: THREE.Group[];
}

const recolorTexCache = new Map<string, THREE.Texture>();

function recolorVehicleColormap(
  baseTex: THREE.Texture,
  targetHex: string,
  cacheKey: string,
): THREE.Texture | null {
  const cached = recolorTexCache.get(cacheKey);
  if (cached) return cached;
  const img = baseTex.image as HTMLImageElement | ImageBitmap | HTMLCanvasElement | undefined;
  if (!img || !('width' in img) || img.width === 0 || img.height === 0) return null;
  const w = img.width;
  const h = img.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;
  const tc = new THREE.Color(targetHex);
  const tr = Math.round(tc.r * 255);
  const tg = Math.round(tc.g * 255);
  const tb = Math.round(tc.b * 255);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC === 0 ? 0 : (maxC - minC) / maxC;
    // Recolor Kenney SUV yellow/tan body paint & blue lower bumpers while keeping red taillights, dark tires, and light glass intact
    const isRedLight = r > 150 && g < 90 && b < 90;
    const isDarkTrim = maxC < 52;
    const isLightGlass = b > r + 18 && b > 175 && minC > 130;
    if (!isRedLight && !isDarkTrim && !isLightGlass && sat > 0.22) {
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 210;
      data[i] = Math.min(255, Math.round(tr * lum * 0.92 + 12));
      data[i + 1] = Math.min(255, Math.round(tg * lum * 0.92 + 12));
      data[i + 2] = Math.min(255, Math.round(tb * lum * 0.92 + 12));
    }
  }
  ctx.putImageData(imageData, 0, 0);
  const newTex = new THREE.CanvasTexture(canvas);
  newTex.colorSpace = THREE.SRGBColorSpace;
  newTex.flipY = baseTex.flipY;
  newTex.wrapS = baseTex.wrapS;
  newTex.wrapT = baseTex.wrapT;
  recolorTexCache.set(cacheKey, newTex);
  return newTex;
}

/**
 * Loads a Kenney Car-Kit / Tractor GLB, turns +Z forward to -Z forward,
 * normalizes size, and extracts wheel meshes for live spin & steering.
 */
export async function instantiateRealVehicleGlb(
  url: string,
  targetSize: { width: number; height: number; length: number },
  castShadow = true,
  bodyTintHex?: string,
): Promise<RealVehicleGlbResult> {
  const gltf = await loadGlbAssetCached(url);
  const root = new THREE.Group();
  const model = gltf.scene.clone(true);

  model.rotation.y = Math.PI;
  model.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
      if (bodyTintHex && mesh.name === 'body' && mesh.material) {
        const clonedMat = (mesh.material as THREE.MeshStandardMaterial).clone();
        if (clonedMat.map) {
          const recolored = recolorVehicleColormap(clonedMat.map, bodyTintHex, `${url}::${bodyTintHex}`);
          if (recolored) clonedMat.map = recolored;
        }
        clonedMat.roughness = 0.28;
        clonedMat.metalness = 0.38;
        mesh.material = clonedMat;
      }
    }
  });

  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);
  const sc = Math.min(
    targetSize.width / Math.max(0.001, size.x),
    targetSize.height / Math.max(0.001, size.y),
    targetSize.length / Math.max(0.001, size.z),
  );
  model.scale.setScalar(sc);
  model.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(model);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  model.position.x -= scaledCenter.x;
  model.position.z -= scaledCenter.z;
  model.position.y -= scaledBox.min.y;
  model.updateMatrixWorld(true);

  root.add(model);

  const wheels: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Group[] = [];

  for (const wheelName of [
    'wheel-front-left',
    'wheel-front-right',
    'wheel-back-left',
    'wheel-back-right',
  ]) {
    const wObj = model.getObjectByName(wheelName);
    if (!wObj || !wObj.parent) continue;
    if (wheelName.includes('front')) {
      const pivot = new THREE.Group();
      pivot.position.copy(wObj.position);
      wObj.parent.add(pivot);
      wObj.position.set(0, 0, 0);
      pivot.add(wObj);
      frontSteerPivots.push(pivot);
    }
    wheels.push(wObj);
  }

  return { root, wheels, frontSteerPivots };
}

export async function instantiateAnimatedAnimalGlb(
  url: string,
  targetHeight: number,
  preferredClipPattern: RegExp,
  castShadow = true,
): Promise<{ group: THREE.Group; mixer: THREE.AnimationMixer | null }> {
  const gltf = await loadGlbAssetCached(url);
  const group = new THREE.Group();
  const model = SkeletonUtils.clone(gltf.scene);
  model.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
    }
  });
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);
  const sc = targetHeight / Math.max(0.001, size.y);
  model.scale.setScalar(sc);
  model.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(model);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= scaledBox.min.y;
  group.add(model);

  let mixer: THREE.AnimationMixer | null = null;
  if (gltf.animations.length > 0) {
    mixer = new THREE.AnimationMixer(model);
    const clip =
      gltf.animations.find((a) => preferredClipPattern.test(a.name)) ?? gltf.animations[0];
    const action = mixer.clipAction(clip);
    action.timeScale = 0.85;
    action.play();
  }
  return { group, mixer };
}

export async function instantiateStaticPropGlb(
  url: string,
  targetHeight: number,
  castShadow = true,
): Promise<THREE.Group> {
  const gltf = await loadGlbAssetCached(url);
  const group = new THREE.Group();
  const model = gltf.scene.clone(true);
  model.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = true;
    }
  });
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  box.getSize(size);
  const sc = targetHeight / Math.max(0.001, size.y);
  model.scale.setScalar(sc);
  model.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(model);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);
  model.position.x -= center.x;
  model.position.z -= center.z;
  model.position.y -= scaledBox.min.y;
  group.add(model);
  return group;
}
