import { MissionDef, MissionState, Vec2 } from './types';

export const MISSIONS: MissionDef[] = [
  {
    id: 1,
    title: 'Hauz Khas Awakening',
    district: 'hauz_khas',
    briefing:
      'Welcome to South Delhi. Hop in the Kala Sher SUV or walk the lane to scout the Village cafes, Fort Gate, and Lakefront.',
    rewardMoney: 5000,
    timeLimitSec: null,
    objectives: [
      {
        id: 'm1_cafe',
        label: 'Check in at Social Rooftop Cafe Strip',
        target: { x: 0, z: -20 },
        radius: 10,
      },
      {
        id: 'm1_fort',
        label: 'Visit the Hauz Khas Fort Entrance',
        target: { x: 0, z: -72 },
        radius: 12,
      },
      {
        id: 'm1_lake',
        label: 'Reach the Lakefront Promenade',
        target: { x: -58, z: -70 },
        radius: 12,
      },
    ],
  },
  {
    id: 2,
    title: 'Chai & Parcel Run',
    district: 'greater_kailash',
    briefing:
      'Pick up an urgent designer parcel from Hauz Khas and deliver it across Outer Ring Road to GK M-Block Market.',
    rewardMoney: 12000,
    timeLimitSec: null,
    objectives: [
      {
        id: 'm2_pickup',
        label: 'Collect Parcel at Kunzum Chai Cafe',
        target: { x: 10, z: -36 },
        radius: 10,
      },
      {
        id: 'm2_deliver',
        label: 'Deliver Parcel to GK M-Block Market',
        target: { x: 240, z: -140 },
        radius: 14,
      },
    ],
  },
  {
    id: 3,
    title: 'M-Block to Citywalk',
    district: 'saket',
    briefing:
      'A VIP client is waiting at GK-1 Luxury Avenue. Drive them south via Hansraj Marg to Saket Citywalk Mall.',
    rewardMoney: 15000,
    timeLimitSec: null,
    objectives: [
      {
        id: 'm3_pickup',
        label: 'Pick up VIP at GK Luxury Avenue',
        target: { x: 205, z: -60 },
        radius: 12,
        requiresVehicle: true,
      },
      {
        id: 'm3_drop',
        label: 'Drop off at Saket Citywalk Entrance',
        target: { x: 205, z: 205 },
        radius: 15,
        requiresVehicle: true,
      },
    ],
  },
  {
    id: 4,
    title: 'Press Enclave Timed Run',
    district: 'vasant_kunj',
    briefing:
      'Beat rush hour! Drive from Saket Plaza to Vasant Square in Vasant Kunj in under 85 seconds.',
    rewardMoney: 25000,
    timeLimitSec: 85,
    objectives: [
      {
        id: 'm4_mid',
        label: 'Cross Sri Aurobindo Junction',
        target: { x: 90, z: 160 },
        radius: 16,
      },
      {
        id: 'm4_finish',
        label: 'Reach Vasant Square Plaza before timer expires',
        target: { x: -240, z: -150 },
        radius: 18,
      },
    ],
  },
  {
    id: 5,
    title: 'Qutub Street Circuit',
    district: 'mehrauli',
    briefing:
      'South Delhi Midnight Circuit: blast through all 4 checkpoints from Vasant Kunj around the Qutub Spire to Saket!',
    rewardMoney: 40000,
    timeLimitSec: 120,
    isRace: true,
    objectives: [
      {
        id: 'm5_cp1',
        label: 'Checkpoint 1: Nelson Mandela Junction',
        target: { x: -240, z: 20 },
        radius: 16,
        requiresVehicle: true,
      },
      {
        id: 'm5_cp2',
        label: 'Checkpoint 2: Qutub Spire Approach',
        target: { x: -200, z: 160 },
        radius: 16,
        requiresVehicle: true,
      },
      {
        id: 'm5_cp3',
        label: 'Checkpoint 3: Mehrauli-Gurgaon Turn',
        target: { x: -200, z: 260 },
        radius: 16,
        requiresVehicle: true,
      },
      {
        id: 'm5_cp4',
        label: 'Finish Line: Saket South Boulevard',
        target: { x: 200, z: 260 },
        radius: 18,
        requiresVehicle: true,
      },
    ],
  },
  {
    id: 6,
    title: 'Capital Escape',
    district: 'mehrauli',
    briefing:
      'Delhi Police PCR units have locked onto your plates! Evade the patrol cars and reach the Mehrauli Heritage Safehouse.',
    rewardMoney: 75000,
    timeLimitSec: null,
    wantedOnStart: 3,
    objectives: [
      {
        id: 'm6_decoy',
        label: 'Break through Outer Ring Blockade',
        target: { x: 0, z: 20 },
        radius: 16,
      },
      {
        id: 'm6_safe',
        label: 'Reach Mehrauli Heritage Safehouse',
        target: { x: -162, z: 185 },
        radius: 16,
      },
    ],
  },
  {
    id: 7,
    title: 'Chandni Chowk Badmashi',
    district: 'old_delhi',
    briefing:
      'Drive north past India Gate and Connaught Place into Old Delhi Chandni Chowk to collect the weekly market protection.',
    rewardMoney: 90000,
    timeLimitSec: null,
    objectives: [
      {
        id: 'm7_indiagate',
        label: 'Cruise past India Gate Arch',
        target: { x: 0, z: -340 },
        radius: 22,
        requiresVehicle: true,
      },
      {
        id: 'm7_cp',
        label: 'Pick up contact at Connaught Place Circle',
        target: { x: -40, z: -500 },
        radius: 22,
        requiresVehicle: true,
      },
      {
        id: 'm7_chandni',
        label: 'Meet Ustad outside Jama Masjid & Red Fort',
        target: { x: 180, z: -560 },
        radius: 22,
      },
    ],
  },
  {
    id: 8,
    title: 'NH-48 Systumm Convoy',
    district: 'gurgaon',
    briefing:
      'High-speed NCR showdown! Blast from Gurgaon CyberHub across the Yamuna to Noida Sector 18 before the timer runs out.',
    rewardMoney: 150000,
    timeLimitSec: 150,
    isRace: true,
    objectives: [
      {
        id: 'm8_cyber',
        label: 'Rally at Gurgaon CyberHub (HR-26)',
        target: { x: -520, z: 220 },
        radius: 24,
        requiresVehicle: true,
      },
      {
        id: 'm8_faridabad',
        label: 'Cross Faridabad Badkhal Toll',
        target: { x: 260, z: 540 },
        radius: 24,
        requiresVehicle: true,
      },
      {
        id: 'm8_noida',
        label: 'Finish at Noida Sector 18 Market (UP-16)',
        target: { x: 520, z: -80 },
        radius: 26,
        requiresVehicle: true,
      },
    ],
  },
  {
    id: 9,
    title: 'NCR Don Finale',
    district: 'ghaziabad',
    briefing:
      'UP-14, UP-16, HR-26 & DL Police are all after you! Smash through Ghaziabad Indirapuram and escape to Choudhary Haweli.',
    rewardMoney: 250000,
    timeLimitSec: null,
    wantedOnStart: 5,
    objectives: [
      {
        id: 'm9_gzb',
        label: 'Assert dominance at Ghaziabad Chowk (UP-14)',
        target: { x: 540, z: -480 },
        radius: 24,
        requiresVehicle: true,
      },
      {
        id: 'm9_home',
        label: 'Escape all police back to Jat Ki Haweli',
        target: { x: -96, z: 74 },
        radius: 18,
      },
    ],
  },
];

export function createInitialMissionState(completedIds: number[] = []): MissionState {
  const nextMission = MISSIONS.find((m) => !completedIds.includes(m.id));
  if (!nextMission) {
    return {
      activeMissionId: null,
      objectiveIndex: 0,
      completedMissionIds: [...completedIds],
      timerRemaining: null,
      status: 'completed',
    };
  }
  return {
    activeMissionId: nextMission.id,
    objectiveIndex: 0,
    completedMissionIds: [...completedIds],
    timerRemaining: nextMission.timeLimitSec,
    status: 'active',
  };
}

export function getActiveMissionDef(state: MissionState): MissionDef | null {
  if (state.activeMissionId == null) return null;
  return MISSIONS.find((m) => m.id === state.activeMissionId) ?? null;
}

export function stepMissionState(
  state: MissionState,
  playerPos: Vec2,
  inVehicle: boolean,
  dt: number,
): {
  next: MissionState;
  event: 'none' | 'objective_advance' | 'mission_complete' | 'mission_failed';
  rewardMoney: number;
  completedMissionId?: number;
  completedMissionTitle?: string;
} {
  if (state.status !== 'active') {
    return { next: state, event: 'none', rewardMoney: 0 };
  }
  const mission = getActiveMissionDef(state);
  if (!mission) {
    return { next: state, event: 'none', rewardMoney: 0 };
  }

  let nextTimer = state.timerRemaining;
  if (nextTimer !== null) {
    nextTimer -= dt;
    if (nextTimer <= 0) {
      return {
        next: {
          ...state,
          timerRemaining: 0,
          status: 'failed',
          failReason: 'Time ran out before reaching the destination.',
        },
        event: 'mission_failed',
        rewardMoney: 0,
      };
    }
  }

  const obj = mission.objectives[state.objectiveIndex];
  if (!obj) {
    return { next: state, event: 'none', rewardMoney: 0 };
  }

  const dist = Math.hypot(playerPos.x - obj.target.x, playerPos.z - obj.target.z);
  const canTrigger = dist <= obj.radius && (!obj.requiresVehicle || inVehicle);

  if (canTrigger) {
    if (state.objectiveIndex + 1 < mission.objectives.length) {
      return {
        next: {
          ...state,
          objectiveIndex: state.objectiveIndex + 1,
          timerRemaining: nextTimer,
        },
        event: 'objective_advance',
        rewardMoney: 0,
      };
    } else {
      const updatedCompleted = state.completedMissionIds.includes(mission.id)
        ? state.completedMissionIds
        : [...state.completedMissionIds, mission.id];
      const nextMission = MISSIONS.find((m) => !updatedCompleted.includes(m.id));
      return {
        next: {
          activeMissionId: nextMission ? nextMission.id : null,
          objectiveIndex: 0,
          completedMissionIds: updatedCompleted,
          timerRemaining: nextMission ? nextMission.timeLimitSec : null,
          status: nextMission ? 'active' : 'completed',
        },
        event: 'mission_complete',
        rewardMoney: mission.rewardMoney,
        completedMissionId: mission.id,
        completedMissionTitle: mission.title,
      };
    }
  }

  return {
    next: { ...state, timerRemaining: nextTimer },
    event: 'none',
    rewardMoney: 0,
  };
}
