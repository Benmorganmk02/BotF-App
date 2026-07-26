export type DuelRegion = 'head' | 'torso' | 'rightArm' | 'leftArm' | 'legs';

export const DUEL_REGIONS: { key: DuelRegion; label: string }[] = [
  { key: 'head', label: 'Head' },
  { key: 'torso', label: 'Torso' },
  { key: 'rightArm', label: 'R. Arm' },
  { key: 'leftArm', label: 'L. Arm' },
  { key: 'legs', label: 'Legs' },
];

export type AttackType = 'light' | 'heavy';

export interface DuelDie {
  id: string;
  value: number; // 1-6
  pointModifier: number; // negative from counterattack/counterdefense
  source: 'pool' | 'charge' | 'brace';
}

/** A single attack sequence: region + type + assigned dice */
export interface AttackSequence {
  id: string;
  region: DuelRegion;
  attackType: AttackType;
  diceIds: string[]; // max 3 (or 5 if charged)
  charged: boolean; // this sequence has charge bonus (cap = 5)
}

export interface DuelState {
  activeFormKey: string | null;
  rolled: boolean;
  dice: DuelDie[];
  tray: string[]; // die IDs not yet assigned
  sequences: AttackSequence[]; // ordered attack list
  defense: Record<DuelRegion, string[]>; // die IDs per region defense
  selectedDieId: string | null;
  reactionsUsed: number;
  disengaged: boolean;
  // Form bonus state
  opponentCount: number;
  targetDSPts: number;
  bonusDefenseAlloc: Record<DuelRegion, number>; // distributed flat defense pts
  autoDefendRegions: DuelRegion[]; // player-chosen auto-defended regions (besides torso)
}

export function emptyDefense(): Record<DuelRegion, string[]> {
  return { head: [], torso: [], rightArm: [], leftArm: [], legs: [] };
}

export function emptyBonusDefenseAlloc(): Record<DuelRegion, number> {
  return { head: 0, torso: 0, rightArm: 0, leftArm: 0, legs: 0 };
}

export function initialDuelState(): DuelState {
  return {
    activeFormKey: null,
    rolled: false,
    dice: [],
    tray: [],
    sequences: [],
    defense: emptyDefense(),
    selectedDieId: null,
    reactionsUsed: 0,
    disengaged: false,
    opponentCount: 1,
    targetDSPts: 0,
    bonusDefenseAlloc: emptyBonusDefenseAlloc(),
    autoDefendRegions: [],
  };
}

/**
 * Calculate the consecutive-region penalty multiplier for a sequence at a given index.
 * Returns 0 for no penalty, 1 for 2nd consecutive, 2 for 3rd consecutive, etc.
 */
export function getConsecutivePenalty(sequences: AttackSequence[], index: number): number {
  let streak = 0;
  const targetRegion = sequences[index].region;
  for (let i = index - 1; i >= 0; i--) {
    if (sequences[i].region === targetRegion) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

/** Get total effective points for an attack sequence, including consecutive penalty and form bonus */
export function calcSequencePoints(dice: DuelDie[], seq: AttackSequence, penalty: number, atkDieBonus = 0): number {
  return seq.diceIds.reduce((sum, id) => {
    const d = dice.find(dd => dd.id === id);
    if (!d) return sum;
    return sum + Math.max(0, d.value + d.pointModifier + atkDieBonus - penalty);
  }, 0);
}

/** Raw points (no consecutive penalty, but includes atkDieBonus) */
export function calcSequenceRawPoints(dice: DuelDie[], seq: AttackSequence, atkDieBonus = 0): number {
  return seq.diceIds.reduce((sum, id) => {
    const d = dice.find(dd => dd.id === id);
    return sum + (d ? Math.max(0, d.value + d.pointModifier + atkDieBonus) : 0);
  }, 0);
}

/** Defense points for a region (dice + form die bonus + flat bonus allocation) */
export function calcDefensePoints(dice: DuelDie[], dieIds: string[], defDieBonus = 0, flatBonus = 0): number {
  const diceTotal = dieIds.reduce((sum, id) => {
    const d = dice.find(dd => dd.id === id);
    return sum + (d ? Math.max(0, d.value + d.pointModifier + defDieBonus) : 0);
  }, 0);
  return diceTotal + flatBonus;
}

let _ctr = 0;
export function rollD6(): number { return Math.floor(Math.random() * 6) + 1; }
export function createDie(source: 'pool' | 'charge' | 'brace' = 'pool', bonusPts = 0): DuelDie {
  return { id: `die_${Date.now()}_${_ctr++}`, value: rollD6(), pointModifier: bonusPts, source };
}
export function createSequenceId(): string { return `seq_${Date.now()}_${_ctr++}`; }
