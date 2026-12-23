import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CP_VAULT_HEIST,
  TERRITORIES,
  WEAPONS,
  calcEmpireIncome,
  createInitialHeistState,
  findBestAimTarget,
  getArmorDamageFactor,
  getNitroCapacity,
  getRankForCred,
  stepHeistState,
} from './actionSystems';
import {
  BUILDINGS,
  DISTRICTS,
  ROADS,
  STATIC_COLLIDERS,
  findGpsRoute,
  getDistrictAt,
  isPointOnRoad,
} from './worldLayout';
import {
  VEHICLE_CATALOG,
  resolveCircleAABB,
  stepPlayerPhysics,
  stepVehiclePhysics,
} from './physics';
import { MISSIONS, createInitialMissionState, stepMissionState } from './missions';
import { LANGUAGE_OPTIONS, UI_STRINGS } from './i18n';
import {
  COORD_LIMIT,
  buildRoomInviteUrl,
  clampCoord,
  generateRoomCode,
  getRelayTopicPrefix,
  isKnownStaticHost,
  parseRoomFromSearch,
  sanitizeChatText,
  sanitizePlayerName,
  sanitizeRoomCode,
  sanitizeVehicleKind,
} from './multiplayerProtocol';
import {
  HAWELI_SAFEHOUSE,
  KHET_BOUNDS,
  createInitialFarmPlots,
  findNearestFarmPlot,
  harvestWithTractor,
  interactWithFarmPlot,
  stepFarmPlots,
} from './farming';
import {
  FLYOVERS,
  INTERACTIVE_SPOTS,
  OUTER_KHETS,
  YAMUNA_RIVER,
  findNearestInteractiveSpot,
  getGroundHeightAt,
  isPointInYamuna,
} from './worldFeatures';
import {
  INTERIOR_DEFS,
  clampPlayerToInterior,
  findNearestInteriorEntry,
  findNearestInteriorStation,
} from './interiors';
import { normalizeSaveData } from './saveSystem';
import { PlayerRuntime, VehicleRuntime } from './types';

test('all 12 Delhi NCR districts are defined and lookup works', () => {
  assert.equal(DISTRICTS.length, 12);
  assert.equal(getDistrictAt(0, 20).id, 'hauz_khas');
  assert.equal(getDistrictAt(240, -60).id, 'greater_kailash');
  assert.equal(getDistrictAt(200, 220).id, 'saket');
  assert.equal(getDistrictAt(-210, 200).id, 'mehrauli');
  assert.equal(getDistrictAt(-220, -150).id, 'vasant_kunj');
  assert.equal(getDistrictAt(0, -390).id, 'lutyens');
  assert.equal(getDistrictAt(0, -540).id, 'connaught_place');
  assert.equal(getDistrictAt(200, -590).id, 'old_delhi');
  assert.equal(getDistrictAt(-540, 120).id, 'gurgaon');
  assert.equal(getDistrictAt(540, -120).id, 'noida');
  assert.equal(getDistrictAt(540, -520).id, 'ghaziabad');
  assert.equal(getDistrictAt(220, 560).id, 'faridabad');
  assert.equal(Object.keys(VEHICLE_CATALOG).length, 21);
  assert.equal(MISSIONS.length, 9);
});

test('spawn position is on a clear open road and not colliding with buildings', () => {
  assert.equal(isPointOnRoad(0, 28), true);
  const resolved = resolveCircleAABB(0, 28, 0.5, STATIC_COLLIDERS);
  assert.equal(resolved.hit, false);
  assert.equal(ROADS.length >= 15, true);
  assert.equal(BUILDINGS.length >= 20, true);
});

test('GPS pathfinder computes a connected route across districts', () => {
  const route = findGpsRoute({ x: 0, z: 28 }, { x: 240, z: -140 });
  assert.ok(route.length >= 3);
  assert.deepEqual(route[0], { x: 0, z: 28 });
  assert.deepEqual(route[route.length - 1], { x: 240, z: -140 });
});

test('player walking, jumping, and collision grounding work', () => {
  const player: PlayerRuntime = {
    x: 0,
    y: 0,
    z: 28,
    vy: 0,
    heading: 0,
    speed: 0,
    walkPhase: 0,
    grounded: true,
    coyoteTimer: 0.1,
    jumpBufferTimer: 0,
    health: 100,
    stamina: 100,
    inVehicleId: null,
  };

  // Walk forward (-Z)
  for (let i = 0; i < 20; i++) {
    stepPlayerPhysics(
      player,
      {
        forward: 1,
        right: 0,
        sprint: false,
        jumpOrHandbrake: false,
        jumpJustPressed: i === 0,
      },
      0,
      0.016,
      STATIC_COLLIDERS,
    );
  }
  assert.ok(player.z < 28, 'player should advance along -Z');
  assert.ok(player.y > 0, 'player should jump upward');

  // Let player settle back on ground
  for (let i = 0; i < 60; i++) {
    stepPlayerPhysics(
      player,
      {
        forward: 0,
        right: 0,
        sprint: false,
        jumpOrHandbrake: false,
        jumpJustPressed: false,
      },
      0,
      0.02,
      STATIC_COLLIDERS,
    );
  }
  assert.equal(player.y, 0);
  assert.equal(player.grounded, true);
});

test('Thar SUV vehicle physics accelerates, steers, and collides safely', () => {
  const suv: VehicleRuntime = {
    id: 'player_suv',
    spec: VEHICLE_CATALOG.suv_thar,
    x: 0,
    y: 0,
    z: 18,
    heading: 0,
    speed: 0,
    lateralVel: 0,
    steerAngle: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    health: 100,
    isPlayerDriven: true,
  };

  for (let i = 0; i < 40; i++) {
    stepVehiclePhysics(
      suv,
      {
        forward: 1,
        right: 0.5,
        sprint: false,
        jumpOrHandbrake: false,
        jumpJustPressed: false,
      },
      0.03,
      STATIC_COLLIDERS,
      false,
    );
  }
  assert.ok(suv.speed > 5, 'SUV should accelerate');
  assert.ok(suv.wheelSpin > 0, 'wheels should rotate');
  assert.notEqual(suv.heading, 0, 'steering should turn vehicle');
  assert.equal(suv.isBraking, false);

  stepVehiclePhysics(
    suv,
    {
      forward: 0,
      right: 0,
      sprint: false,
      jumpOrHandbrake: true,
      jumpJustPressed: false,
    },
    0.03,
    STATIC_COLLIDERS,
    false,
  );
  assert.equal(suv.isBraking, true, 'handbrake should engage brake light state');
});

test('mission progression advances and triggers timed failure when timer expires', () => {
  let state = createInitialMissionState([]);
  assert.equal(state.activeMissionId, 1);

  // Reach objective 1 of mission 1
  const res1 = stepMissionState(state, { x: 0, z: -20 }, false, 0.016);
  assert.equal(res1.event, 'objective_advance');
  state = res1.next;

  // Reach objective 2
  const res2 = stepMissionState(state, { x: 0, z: -72 }, false, 0.016);
  assert.equal(res2.event, 'objective_advance');
  state = res2.next;

  // Reach objective 3 -> completes mission 1 and moves to mission 2
  const res3 = stepMissionState(state, { x: -58, z: -70 }, false, 0.016);
  assert.equal(res3.event, 'mission_complete');
  assert.equal(res3.rewardMoney, 5000);
  assert.equal(res3.next.activeMissionId, 2);

  // Test Mission 4 timer expiration
  const timedState = createInitialMissionState([1, 2, 3]);
  assert.equal(timedState.activeMissionId, 4);
  const failRes = stepMissionState(timedState, { x: 0, z: 0 }, true, 90);
  assert.equal(failRes.event, 'mission_failed');
  assert.equal(failRes.next.status, 'failed');
});

test('Haryanvi, Hindi, and English localization covers all districts and missions', () => {
  assert.equal(LANGUAGE_OPTIONS.length, 3);
  for (const opt of LANGUAGE_OPTIONS) {
    const t = UI_STRINGS[opt.id];
    assert.ok(t.titleMain.length > 0);
    for (const d of DISTRICTS) {
      assert.ok(t.districtNames[d.id], `Missing district name ${d.id} for ${opt.id}`);
    }
    for (const m of MISSIONS) {
      assert.ok(t.missionTitles[m.id], `Missing mission title ${m.id} for ${opt.id}`);
      for (const o of m.objectives) {
        assert.ok(t.objectiveLabels[o.id], `Missing objective label ${o.id} for ${opt.id}`);
      }
    }
  }
});

test('multiplayer protocol sanitization clamps coords and cleans user strings', () => {
  assert.equal(sanitizeRoomCode('delhi vip!! 99'), 'DELHIVIP99');
  assert.equal(sanitizeRoomCode(''), 'SOUTH-DELHI-1');
  assert.equal(sanitizePlayerName('  <Choudhary>\nJat  '), 'ChoudharyJat');
  assert.equal(sanitizeChatText('Ram\nRam<script>'), 'Ram Ram script');
  assert.equal(clampCoord(9999, -500, 500, 0), 500);
  assert.equal(clampCoord(Number.NaN, -500, 500, 12), 12);
  assert.equal(sanitizeVehicleKind('suv_thar'), 'suv_thar');
  assert.equal(sanitizeVehicleKind('flying_ufo'), 'suv_thar');
  assert.ok(COORD_LIMIT >= 740, 'Multiplayer coord limit must cover full 12-district Delhi NCR map');
  const code = generateRoomCode();
  assert.match(code, /^DL-[A-Z0-9]{4}$/);
  assert.equal(parseRoomFromSearch('?room=dl_99&autostart=1'), 'DL_99');
  assert.equal(parseRoomFromSearch('?foo=bar'), null);
  assert.equal(
    buildRoomInviteUrl('dl 42!', 'https://south-delhi.netlify.app/?autostart=1&foo=1'),
    'https://south-delhi.netlify.app/?foo=1&room=DL42',
  );
  assert.equal(isKnownStaticHost('south-delhi.netlify.app'), true);
  assert.equal(isKnownStaticHost('my-game.vercel.app'), true);
  assert.equal(isKnownStaticHost('localhost'), false);
  assert.equal(getRelayTopicPrefix('dl 42!'), 'southdelhi-ncr-mp-v2/DL42');
});

test('Jat Haweli Khet farming lifecycle: plant, water 2x speed, harvest, and tractor harvest', () => {
  const plots = createInitialFarmPlots();
  assert.equal(plots.length, 12);

  // First row starts ripe (stage 4), last row starts empty (stage 0)
  const ripePlot = plots[0];
  const emptyPlot = plots[8];
  assert.equal(ripePlot.stage, 4);
  assert.equal(emptyPlot.stage, 0);

  // Harvest ripe plot on foot
  const harvestRes = interactWithFarmPlot(ripePlot, 'wheat', 1000);
  assert.equal(harvestRes.ok, true);
  assert.equal(harvestRes.action, 'harvest');
  assert.equal(harvestRes.moneyDelta, 550);
  assert.equal(ripePlot.stage, 0);

  // Plant corn on empty plot
  const plantRes = interactWithFarmPlot(emptyPlot, 'corn', 500);
  assert.equal(plantRes.ok, true);
  assert.equal(plantRes.action, 'plant');
  assert.equal(plantRes.moneyDelta, -80);
  assert.equal(emptyPlot.crop, 'corn');
  assert.equal(emptyPlot.stage, 1);

  // Nearest plot helper identifies watering when crop is unwatered stage 1..3
  const near = findNearestFarmPlot(plots, emptyPlot.x, emptyPlot.z, 5);
  assert.equal(near?.action, 'water');

  const waterRes = interactWithFarmPlot(emptyPlot, 'corn', 420);
  assert.equal(waterRes.ok, true);
  assert.equal(waterRes.action, 'water');
  assert.equal(emptyPlot.watered, true);

  // Watered corn advances stage at 2x speed (stageDurationSec = 11 -> 6s * 2 = 12s advances to stage 2)
  const changed = stepFarmPlots(plots, 6);
  assert.equal(changed, true);
  assert.equal(emptyPlot.stage, 2);

  // Tractor driving over remaining ripe row plots harvests multiple plots cleanly
  const tractorRes = harvestWithTractor(plots, plots[1].x, plots[1].z);
  assert.ok(tractorRes.harvestedCount >= 1);
  assert.ok(tractorRes.moneyEarned >= 550);
});

test('Haweli safehouse, Khet, and infill buildings do not overlap roads', () => {
  assert.equal(isPointOnRoad(HAWELI_SAFEHOUSE.x, HAWELI_SAFEHOUSE.z), false);
  assert.equal(isPointOnRoad(KHET_BOUNDS.minX + 5, KHET_BOUNDS.minZ + 5), false);
  for (const b of BUILDINGS) {
    assert.equal(
      isPointOnRoad(b.x, b.z, 0),
      false,
      `Building center ${b.id} (${b.x}, ${b.z}) overlaps road`,
    );
  }
});

test('Delhi NCR interactive spots, Yamuna river, flyover elevation ramps, and outer Khets work cleanly', () => {
  assert.ok(INTERACTIVE_SPOTS.some((s) => s.kind === 'hookah'));
  assert.ok(INTERACTIVE_SPOTS.some((s) => s.kind === 'food'));
  assert.ok(INTERACTIVE_SPOTS.some((s) => s.kind === 'rail_museum'));
  assert.ok(INTERACTIVE_SPOTS.some((s) => s.kind === 'india_gate'));
  assert.ok(INTERACTIVE_SPOTS.some((s) => s.kind === 'lotus_temple'));
  assert.ok(INTERACTIVE_SPOTS.some((s) => s.kind === 'akshardham'));
  assert.ok(INTERACTIVE_SPOTS.some((s) => s.kind === 'daangar'));
  assert.ok(OUTER_KHETS.length >= 10);

  // Hookah & Rail Museum lookup
  assert.equal(findNearestInteractiveSpot(-101.4, 76.0)?.id, 'hookah_haweli');
  assert.equal(findNearestInteractiveSpot(-178, -245)?.id, 'lm_rail_museum');

  // Yamuna river bounds
  assert.equal(isPointInYamuna(YAMUNA_RIVER.centerX, 0), true);
  assert.equal(isPointInYamuna(0, 0), false);

  // Elevated DND Flyway smooth elevation curve
  const dnd = FLYOVERS.find((f) => f.id === 'flyover_dnd')!;
  assert.equal(getGroundHeightAt(dnd.centerX, dnd.centerZ), dnd.height);
  const midRamp = getGroundHeightAt(dnd.centerX + dnd.deckLength * 0.5 + dnd.rampLength * 0.5, dnd.centerZ);
  assert.ok(midRamp > 0 && midRamp < dnd.height, 'Flyover ramp midpoint should smoothly slope');
  assert.equal(getGroundHeightAt(0, 28), 0);
});

test('AAA audit: landmark, Haweli wall, and Yamuna river bank colliders block penetration while keeping bridges & gates open', () => {
  // Landmarks must have solid collision
  assert.equal(resolveCircleAABB(-178, -245, 0.5, STATIC_COLLIDERS).hit, true, 'Rail Museum train must be solid');
  assert.equal(resolveCircleAABB(318, 210, 0.5, STATIC_COLLIDERS).hit, true, 'Lotus Temple must be solid');
  assert.equal(resolveCircleAABB(458, -255, 0.5, STATIC_COLLIDERS).hit, true, 'Akshardham Temple must be solid');
  assert.equal(resolveCircleAABB(-545, -245, 0.5, STATIC_COLLIDERS).hit, true, 'IGI Airport T3 must be solid');

  // Haweli perimeter wall blocks clipping, driveway gate stays open
  assert.equal(resolveCircleAABB(-120, 90, 0.5, STATIC_COLLIDERS).hit, true, 'Haweli west wall must be solid');
  assert.equal(resolveCircleAABB(-96, 63.5, 0.5, STATIC_COLLIDERS).hit, false, 'Haweli north gate must stay open');

  // Yamuna River water blocks off-bridge entry, but all 3 bridges remain completely open
  assert.equal(resolveCircleAABB(392, -150, 0.5, STATIC_COLLIDERS).hit, true, 'Yamuna off-bridge must block driving');
  assert.equal(resolveCircleAABB(392, 20, 0.5, STATIC_COLLIDERS).hit, false, 'DND Flyway crossing must stay open');
  assert.equal(resolveCircleAABB(392, -340, 0.5, STATIC_COLLIDERS).hit, false, 'Akshardham Bridge crossing must stay open');
  assert.equal(resolveCircleAABB(392, -500, 0.5, STATIC_COLLIDERS).hit, false, 'Signature Bridge crossing must stay open');
});

test('walk-in interiors: doorways stay unobstructed, stations resolve, and players clamp inside walls', () => {
  assert.equal(INTERIOR_DEFS.length, 3);
  for (const def of INTERIOR_DEFS) {
    const col = resolveCircleAABB(def.entryX, def.entryZ, 0.5, STATIC_COLLIDERS);
    assert.equal(col.hit, false, `${def.id} doorway entry (${def.entryX}, ${def.entryZ}) must not collide with walls`);
    assert.equal(findNearestInteriorEntry(def.entryX, def.entryZ)?.id, def.id);
    const exit = findNearestInteriorStation(def.id, def.stations[0].x, def.stations[0].z);
    assert.equal(exit?.kind, 'exit');

    const clamped = clampPlayerToInterior(def.id, def.originX + 999, def.originZ - 999, 0.5);
    assert.ok(clamped.x < def.originX + def.width * 0.5);
    assert.ok(clamped.z > def.originZ - def.depth * 0.5);
  }
});

test('Gangstar action systems: weapons, aim-assist, ranks, territories, and upgrades work accurately', () => {
  assert.ok(WEAPONS.pistol.range > WEAPONS.fists.range);
  assert.equal(TERRITORIES.length, 6);
  assert.equal(calcEmpireIncome([]), 0);
  assert.equal(calcEmpireIncome(['hk_club', 'cp_plaza']), 850);

  assert.equal(getRankForCred(0).level, 1);
  assert.equal(getRankForCred(450).level, 3);
  assert.equal(getRankForCred(2000).titleEn, 'Capital Kingpin');

  assert.ok(getNitroCapacity(4) > getNitroCapacity(1));
  assert.ok(getArmorDamageFactor(4) < getArmorDamageFactor(1));

  // Facing north (yaw = 0 -> forward is -Z)
  const hit = findBestAimTarget(0, 0, 0, 40, [
    { id: 'behind', x: 0, z: 12, alive: true },
    { id: 'ahead', x: 2, z: -15, alive: true },
    { id: 'dead', x: 0, z: -5, alive: false },
  ]);
  assert.equal(hit?.id, 'ahead');
});

test('CP Central Bank heist state machine transitions cleanly through crack, escape, and cooldown', () => {
  const init = createInitialHeistState();
  assert.equal(init.phase, 'ready');

  const cracking = { phase: 'cracking' as const, timerSec: 2 };
  const cracked = stepHeistState(cracking, 2.5, { x: CP_VAULT_HEIST.x, z: CP_VAULT_HEIST.z });
  assert.equal(cracked.event, 'cracked');
  assert.equal(cracked.next.phase, 'escape');

  const escaped = stepHeistState(cracked.next, 0.5, CP_VAULT_HEIST.escapePoint);
  assert.equal(escaped.event, 'escaped');
  assert.equal(escaped.next.phase, 'cooldown');

  const readyAgain = stepHeistState(escaped.next, 45, CP_VAULT_HEIST.escapePoint);
  assert.equal(readyAgain.event, 'ready');
  assert.equal(readyAgain.next.phase, 'ready');
});

test('QA regression: save normalization rejects void interior coords, clamps invalid values, and deduplicates arrays', () => {
  const cleaned = normalizeSaveData({
    version: 1,
    playerX: 2000,
    playerZ: 2000,
    playerHeading: Number.NaN,
    money: -999,
    timeOfDay: 27,
    streetCred: -40,
    nitroLevel: 99,
    armorLevel: 0,
    completedMissionIds: [1, 1, 2, -3],
    ownedTerritoryIds: ['hk_club', 'hk_club', 'cp_plaza'],
    unlockedWeapons: ['pistol', 'pistol'],
    unlockedVehicles: [],
  });
  assert.ok(cleaned);
  assert.equal(cleaned.playerX, 0);
  assert.equal(cleaned.playerZ, 14);
  assert.equal(cleaned.playerHeading, 0);
  assert.equal(cleaned.money, 0);
  assert.equal(cleaned.timeOfDay, 3);
  assert.equal(cleaned.streetCred, 0);
  assert.equal(cleaned.nitroLevel, 5);
  assert.equal(cleaned.armorLevel, 1);
  assert.deepEqual(cleaned.completedMissionIds, [1, 2]);
  assert.deepEqual(cleaned.ownedTerritoryIds, ['hk_club', 'cp_plaza']);
  assert.ok(cleaned.unlockedWeapons);
  assert.ok(cleaned.unlockedWeapons.includes('fists'));
  assert.ok(cleaned.unlockedWeapons.includes('pistol'));
  assert.equal(cleaned.unlockedWeapons.length, 2);
  assert.deepEqual(cleaned.unlockedVehicles, ['suv_thar']);

  assert.equal(normalizeSaveData(null), null);
  assert.equal(normalizeSaveData({ version: 2 as 1, playerX: 0, playerZ: 0 }), null);

  // Empire income must not double-count duplicate territory IDs
  assert.equal(calcEmpireIncome(['hk_club', 'hk_club']), 350);
  assert.equal(new Set(TERRITORIES.map((t) => t.id)).size, TERRITORIES.length);

  // Heist vault point & all 6 territory beacons must be clear of building colliders
  assert.equal(
    resolveCircleAABB(CP_VAULT_HEIST.x, CP_VAULT_HEIST.z, 0.5, STATIC_COLLIDERS).hit,
    false,
    'CP Bank Vault spawn must remain unobstructed',
  );
  for (const t of TERRITORIES) {
    assert.equal(
      resolveCircleAABB(t.x, t.z, 0.5, STATIC_COLLIDERS).hit,
      false,
      `Territory ${t.id} beacon must remain unobstructed`,
    );
  }
});
