import { FarmCropType, FarmPlotState } from './types';

export const HAWELI_SAFEHOUSE = {
  x: -96,
  z: 74,
  radius: 10,
};

export const KHET_BOUNDS = {
  minX: -114,
  maxX: -78,
  minZ: 96,
  maxZ: 132,
};

export const CROP_CONFIG: Record<
  FarmCropType,
  { seedCost: number; harvestReward: number; stageDurationSec: number }
> = {
  wheat: { seedCost: 50, harvestReward: 550, stageDurationSec: 8 },
  corn: { seedCost: 80, harvestReward: 820, stageDurationSec: 11 },
};

export function createInitialFarmPlots(): FarmPlotState[] {
  const cols = [-108, -100, -92, -84];
  const rows = [104, 114, 124];
  const plots: FarmPlotState[] = [];
  let id = 0;

  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < cols.length; c++) {
      // Pre-seed the Khet with ripe golden wheat & growing corn so the farm looks alive immediately
      let crop: FarmCropType | null = null;
      let stage: 0 | 1 | 2 | 3 | 4 = 0;
      let watered = false;
      if (r === 0) {
        crop = 'wheat';
        stage = 4; // Ripe golden wheat ready to harvest right away!
        watered = true;
      } else if (r === 1) {
        crop = c % 2 === 0 ? 'corn' : 'wheat';
        stage = 2;
        watered = c % 2 === 0;
      }
      plots.push({
        id,
        x: cols[c],
        z: rows[r],
        crop,
        stage,
        growthSec: 0,
        watered,
      });
      id++;
    }
  }
  return plots;
}

export function stepFarmPlots(plots: FarmPlotState[], dt: number): boolean {
  let stageChanged = false;
  for (const p of plots) {
    if (!p.crop || p.stage === 0 || p.stage >= 4) continue;
    const cfg = CROP_CONFIG[p.crop];
    const speedMult = p.watered ? 2.0 : 1.0;
    p.growthSec += dt * speedMult;
    if (p.growthSec >= cfg.stageDurationSec) {
      p.growthSec -= cfg.stageDurationSec;
      p.stage = Math.min(4, p.stage + 1) as 0 | 1 | 2 | 3 | 4;
      stageChanged = true;
    }
  }
  return stageChanged;
}

export type FarmPlotAction = 'plant' | 'water' | 'harvest';

export function findNearestFarmPlot(
  plots: FarmPlotState[],
  x: number,
  z: number,
  maxDist = 4.6,
): { plot: FarmPlotState; action: FarmPlotAction } | null {
  let best: FarmPlotState | null = null;
  let bestDist = maxDist;
  for (const p of plots) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (!best) return null;
  if (!best.crop || best.stage === 0) return { plot: best, action: 'plant' };
  if (best.stage >= 4) return { plot: best, action: 'harvest' };
  if (!best.watered) return { plot: best, action: 'water' };
  return null;
}

export function interactWithFarmPlot(
  plot: FarmPlotState,
  chosenCrop: FarmCropType,
  money: number,
): {
  ok: boolean;
  action: FarmPlotAction | 'growing';
  moneyDelta: number;
  cropUsed: FarmCropType | null;
} {
  if (!plot.crop || plot.stage === 0) {
    const cost = CROP_CONFIG[chosenCrop].seedCost;
    if (money < cost) {
      return { ok: false, action: 'plant', moneyDelta: 0, cropUsed: chosenCrop };
    }
    plot.crop = chosenCrop;
    plot.stage = 1;
    plot.growthSec = 0;
    plot.watered = false;
    return { ok: true, action: 'plant', moneyDelta: -cost, cropUsed: chosenCrop };
  }

  if (plot.stage >= 4) {
    const harvested = plot.crop;
    const reward = CROP_CONFIG[harvested].harvestReward;
    plot.crop = null;
    plot.stage = 0;
    plot.growthSec = 0;
    plot.watered = false;
    return { ok: true, action: 'harvest', moneyDelta: reward, cropUsed: harvested };
  }

  if (!plot.watered) {
    plot.watered = true;
    return { ok: true, action: 'water', moneyDelta: 0, cropUsed: plot.crop };
  }

  return { ok: false, action: 'growing', moneyDelta: 0, cropUsed: plot.crop };
}

export function harvestWithTractor(
  plots: FarmPlotState[],
  tractorX: number,
  tractorZ: number,
): { harvestedCount: number; moneyEarned: number } {
  let harvestedCount = 0;
  let moneyEarned = 0;
  for (const p of plots) {
    if (p.crop && p.stage >= 4 && Math.hypot(p.x - tractorX, p.z - tractorZ) < 3.8) {
      moneyEarned += CROP_CONFIG[p.crop].harvestReward;
      p.crop = null;
      p.stage = 0;
      p.growthSec = 0;
      p.watered = false;
      harvestedCount++;
    }
  }
  return { harvestedCount, moneyEarned };
}
