import * as THREE from 'three';
import { CP_VAULT_HEIST, TERRITORIES, TerritoryDef } from './actionSystems';
import { NpcRig, buildNpcRig } from './models';

export interface ActiveRival {
  id: string;
  territoryId: string;
  x: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  fireCooldown: number;
  hitFlashTimer: number;
  walkPhase: number;
  rig: NpcRig;
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
}

export interface LootDrop {
  x: number;
  z: number;
  cash: number;
  cred: number;
  age: number;
  mesh: THREE.Mesh;
}

interface TracerBeam {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
}

interface BurstParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  grow: number;
}

export class ActionVisuals {
  public readonly root = new THREE.Group();
  private territoryRings = new Map<string, { ringMat: THREE.MeshBasicMaterial; beamMat: THREE.MeshBasicMaterial }>();
  private heistRing!: THREE.Mesh;
  private heistBeam!: THREE.Mesh;
  private tracers: TracerBeam[] = [];
  private particles: BurstParticle[] = [];
  private lootDrops: LootDrop[] = [];
  public rivals: ActiveRival[] = [];

  private particleGeo = new THREE.SphereGeometry(0.18, 6, 5);
  private tracerGeo = new THREE.BoxGeometry(0.06, 0.06, 1);
  private lootGeo = new THREE.TorusGeometry(0.45, 0.12, 8, 16);
  private lootMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  private hpBgGeo = new THREE.PlaneGeometry(0.92, 0.12);
  private hpFillGeo = new THREE.PlaneGeometry(0.86, 0.08);
  private hpBgMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide });
  private hpFillMat = new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide });
  private disposableGeos: THREE.BufferGeometry[] = [];
  private disposableMats: THREE.Material[] = [];
  private shadowTex: THREE.Texture;

  constructor(shadowTex: THREE.Texture) {
    this.shadowTex = shadowTex;
    this.disposableGeos.push(this.particleGeo, this.tracerGeo, this.lootGeo, this.hpBgGeo, this.hpFillGeo);
    this.disposableMats.push(this.lootMat, this.hpBgMat, this.hpFillMat);

    // Build 6 Territory Zone Beacons
    const ringGeo = new THREE.RingGeometry(4.2, 5.1, 28);
    ringGeo.rotateX(-Math.PI / 2);
    const beamGeo = new THREE.CylinderGeometry(0.28, 0.55, 18, 10, 1, true);
    this.disposableGeos.push(ringGeo, beamGeo);

    for (const t of TERRITORIES) {
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
      });
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(t.x, 0.12, t.z);
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(t.x, 9, t.z);
      this.root.add(ring, beam);
      this.territoryRings.set(t.id, { ringMat, beamMat });
      this.disposableMats.push(ringMat, beamMat);
    }

    // Build CP Central Bank Vault Heist Beacon
    const hRingGeo = new THREE.RingGeometry(3.4, 4.4, 32);
    hRingGeo.rotateX(-Math.PI / 2);
    const hRingMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.82,
    });
    const hBeamGeo = new THREE.CylinderGeometry(0.35, 0.85, 24, 12, 1, true);
    const hBeamMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.heistRing = new THREE.Mesh(hRingGeo, hRingMat);
    this.heistRing.position.set(CP_VAULT_HEIST.x, 0.14, CP_VAULT_HEIST.z);
    this.heistBeam = new THREE.Mesh(hBeamGeo, hBeamMat);
    this.heistBeam.position.set(CP_VAULT_HEIST.x, 12, CP_VAULT_HEIST.z);
    this.root.add(this.heistRing, this.heistBeam);
    this.disposableGeos.push(hRingGeo, hBeamGeo);
    this.disposableMats.push(hRingMat, hBeamMat);

    // Pre-allocate tracer pool (12)
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0 });
      const mesh = new THREE.Mesh(this.tracerGeo, mat);
      mesh.visible = false;
      this.root.add(mesh);
      this.tracers.push({ mesh, mat, life: 0, maxLife: 0.12 });
      this.disposableMats.push(mat);
    }

    // Pre-allocate particle pool (48) for hit sparks, muzzle puffs, nitro flames & drift smoke
    for (let i = 0; i < 48; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.visible = false;
      this.root.add(mesh);
      this.particles.push({ mesh, mat, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 0.4, grow: 1 });
      this.disposableMats.push(mat);
    }
  }

  public syncTerritoryColors(ownedIds: string[], heistReady: boolean): void {
    const owned = new Set(ownedIds);
    for (const [id, mats] of this.territoryRings.entries()) {
      const color = owned.has(id) ? 0x10b981 : 0xef4444;
      mats.ringMat.color.setHex(color);
      mats.beamMat.color.setHex(color);
      mats.beamMat.opacity = owned.has(id) ? 0.12 : 0.24;
    }
    this.heistBeam.visible = heistReady;
    this.heistRing.visible = heistReady;
  }

  public spawnRivalSquad(territory: TerritoryDef): void {
    this.clearTerritoryRivals(territory.id);
    for (let i = 0; i < territory.rivalCount; i++) {
      const ang = (i / territory.rivalCount) * Math.PI * 2 + 0.4;
      const dist = 6.2 + (i % 2) * 3.2;
      const rx = territory.x + Math.cos(ang) * dist;
      const rz = territory.z + Math.sin(ang) * dist;
      const rig = buildNpcRig(this.shadowTex, i % 2 === 0 ? 0x991b1b : 0x18181b);
      rig.group.position.set(rx, 0, rz);
      const hpBarBg = new THREE.Mesh(this.hpBgGeo, this.hpBgMat);
      hpBarBg.position.set(0, 2.38, 0);
      const hpBarFill = new THREE.Mesh(this.hpFillGeo, this.hpFillMat);
      hpBarFill.position.set(0, 2.38, 0.01);
      rig.group.add(hpBarBg, hpBarFill);
      this.root.add(rig.group);
      this.rivals.push({
        id: `rival_${territory.id}_${i}`,
        territoryId: territory.id,
        x: rx,
        z: rz,
        vx: 0,
        vz: 0,
        hp: territory.rivalHp,
        maxHp: territory.rivalHp,
        alive: true,
        fireCooldown: 1.0 + i * 0.45,
        hitFlashTimer: 0,
        walkPhase: i * 1.1,
        rig,
        hpBarBg,
        hpBarFill,
      });
    }
  }

  public clearTerritoryRivals(territoryId: string): void {
    this.rivals = this.rivals.filter((r) => {
      if (r.territoryId !== territoryId) return true;
      this.root.remove(r.rig.group);
      return false;
    });
  }

  public clearAll(): void {
    for (const r of this.rivals) {
      this.root.remove(r.rig.group);
    }
    this.rivals = [];
    for (const d of this.lootDrops) {
      this.root.remove(d.mesh);
    }
    this.lootDrops = [];
    for (const t of this.tracers) {
      t.life = 0;
      t.mesh.visible = false;
    }
    for (const p of this.particles) {
      p.life = 0;
      p.mesh.visible = false;
    }
  }

  public spawnTracer(
    fromX: number,
    fromY: number,
    fromZ: number,
    toX: number,
    toY: number,
    toZ: number,
    colorHex: number,
  ): void {
    const slot = this.tracers.find((t) => t.life <= 0);
    if (!slot) return;
    const dx = toX - fromX;
    const dy = toY - fromY;
    const dz = toZ - fromZ;
    const len = Math.max(0.4, Math.hypot(dx, dy, dz));
    slot.mesh.position.set((fromX + toX) * 0.5, (fromY + toY) * 0.5, (fromZ + toZ) * 0.5);
    slot.mesh.scale.set(1, 1, len);
    slot.mesh.lookAt(toX, toY, toZ);
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.95;
    slot.life = 0.13;
    slot.maxLife = 0.13;
    slot.mesh.visible = true;
  }

  public spawnBurst(
    x: number,
    y: number,
    z: number,
    colorHex: number,
    count: number,
    spread = 3.5,
    maxLife = 0.42,
    grow = 1.6,
  ): void {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.life > 0) continue;
      p.mesh.position.set(x, y, z);
      p.mesh.scale.setScalar(1);
      p.vx = (Math.random() - 0.5) * spread;
      p.vy = 0.6 + Math.random() * spread * 0.65;
      p.vz = (Math.random() - 0.5) * spread;
      p.mat.color.setHex(colorHex);
      p.mat.opacity = 0.9;
      p.life = maxLife;
      p.maxLife = maxLife;
      p.grow = grow;
      p.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  public spawnLoot(x: number, z: number, cash: number, cred: number): void {
    const mesh = new THREE.Mesh(this.lootGeo, this.lootMat);
    mesh.position.set(x, 0.55, z);
    this.root.add(mesh);
    this.lootDrops.push({ x, z, cash, cred, age: 0, mesh });
  }

  public stepEffects(
    dt: number,
    timeSec: number,
    playerX: number,
    playerZ: number,
    camQuat: THREE.Quaternion,
    onLootPickup: (cash: number, cred: number) => void,
  ): void {
    // Animate beacons gently
    this.heistRing.rotation.z = timeSec * 1.1;

    for (const t of this.tracers) {
      if (t.life <= 0) continue;
      t.life -= dt;
      if (t.life <= 0) {
        t.mesh.visible = false;
      } else {
        t.mat.opacity = t.life / t.maxLife;
      }
    }

    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
      } else {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.vy -= 4.5 * dt;
        const k = 1 - p.life / p.maxLife;
        p.mesh.scale.setScalar(1 + k * p.grow);
        p.mat.opacity = (1 - k) * 0.88;
      }
    }

    // Billboard rival health bars toward camera
    for (const r of this.rivals) {
      if (!r.alive) continue;
      r.hpBarBg.quaternion.copy(camQuat);
      r.hpBarFill.quaternion.copy(camQuat);
      const frac = Math.max(0.01, r.hp / r.maxHp);
      r.hpBarFill.scale.x = frac;
      r.rig.group.position.set(r.x, 0, r.z);
    }

    // Loot pickups
    this.lootDrops = this.lootDrops.filter((drop) => {
      drop.age += dt;
      drop.mesh.rotation.y += dt * 3.0;
      drop.mesh.position.y = 0.55 + Math.sin(drop.age * 4) * 0.14;
      if (Math.hypot(playerX - drop.x, playerZ - drop.z) < 2.9) {
        this.root.remove(drop.mesh);
        onLootPickup(drop.cash, drop.cred);
        return false;
      }
      if (drop.age > 35) {
        this.root.remove(drop.mesh);
        return false;
      }
      return true;
    });
  }

  public dispose(): void {
    for (const r of this.rivals) this.root.remove(r.rig.group);
    this.rivals = [];
    for (const d of this.lootDrops) this.root.remove(d.mesh);
    this.lootDrops = [];
    for (const g of this.disposableGeos) g.dispose();
    for (const m of this.disposableMats) m.dispose();
  }
}
