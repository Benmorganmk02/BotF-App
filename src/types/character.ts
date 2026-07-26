export type AttributeKey = 'str' | 'dex' | 'wis' | 'int' | 'cng' | 'cha';
export type SkillKey =
  | 'athletics' | 'endurance' | 'grip'
  | 'acrobatics' | 'stability' | 'stealth'
  | 'adv' | 'intuition' | 'survival'
  | 'generalKnowledge' | 'advancedKnowledge' | 'investigation'
  | 'converse' | 'deception' | 'infiltration'
  | 'convey' | 'performance' | 'persuasion';

export const ATTRIBUTE_KEYS: AttributeKey[] = ['str', 'dex', 'wis', 'int', 'cng', 'cha'];
export const ATTRIBUTE_INFO: Record<AttributeKey, { full: string; abbr: string; skills: SkillKey[] }> = {
  str: { full: 'Strength', abbr: 'STR', skills: ['athletics', 'endurance', 'grip'] },
  dex: { full: 'Dexterity', abbr: 'DEX', skills: ['acrobatics', 'stability', 'stealth'] },
  wis: { full: 'Wisdom', abbr: 'WIS', skills: ['adv', 'intuition', 'survival'] },
  int: { full: 'Intelligence', abbr: 'INT', skills: ['generalKnowledge', 'advancedKnowledge', 'investigation'] },
  cng: { full: 'Cunning', abbr: 'CNG', skills: ['converse', 'deception', 'infiltration'] },
  cha: { full: 'Charisma', abbr: 'CHA', skills: ['convey', 'performance', 'persuasion'] },
};
export const SKILL_LABELS: Record<SkillKey, string> = {
  athletics: 'Athletics', endurance: 'Endurance', grip: 'Grip',
  acrobatics: 'Acrobatics', stability: 'Stability', stealth: 'Stealth',
  adv: 'Discernment', intuition: 'Intuition', survival: 'Survival',
  generalKnowledge: 'General Knowledge', advancedKnowledge: 'Advanced Knowledge', investigation: 'Investigation',
  converse: 'Converse', deception: 'Deception', infiltration: 'Infiltration',
  convey: 'Convey', performance: 'Performance', persuasion: 'Persuasion',
};
export const SKILL_TO_ATTR: Record<SkillKey, AttributeKey> = {
  athletics: 'str', endurance: 'str', grip: 'str',
  acrobatics: 'dex', stability: 'dex', stealth: 'dex',
  adv: 'wis', intuition: 'wis', survival: 'wis',
  generalKnowledge: 'int', advancedKnowledge: 'int', investigation: 'int',
  converse: 'cng', deception: 'cng', infiltration: 'cng',
  convey: 'cha', performance: 'cha', persuasion: 'cha',
};

export interface Proficiency {
  id: string; name: string; level: number;
  attributes: AttributeKey[]; skills: SkillKey[];
  startingPrime: 0 | 1; itemBonus: number; modifier: number;
  freeLevel?: number;
  isForceSchool?: boolean; isForceMastery?: boolean; autoLevel?: boolean;
  profType?: 'weapon' | 'vocation' | 'bow' | 'crossbow' | 'firearms';
  physicalStat?: 'str' | 'dex';
  /** wis | int for weapon/vocation, int | dex for bow */
  mentalStat?: 'wis' | 'int' | 'dex';
}
export interface SaberForm {
  level: number; physicalStat: 'str' | 'dex'; mentalStat: 'wis' | 'int';
  itemBonus: number; modifier: number;
}
export type ArmorSlot = 'head' | 'rightShoulder' | 'leftShoulder' | 'torso' | 'rightArm' | 'leftArm' | 'rightLeg' | 'leftLeg';
export const ARMOR_SLOTS: ArmorSlot[] = ['head', 'rightShoulder', 'leftShoulder', 'torso', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg'];
export const ARMOR_SLOT_LABELS: Record<ArmorSlot, string> = {
  head: 'Head', rightShoulder: 'R. Shoulder', leftShoulder: 'L. Shoulder',
  torso: 'Torso', rightArm: 'R. Arm', leftArm: 'L. Arm', rightLeg: 'R. Leg', leftLeg: 'L. Leg',
};
export type ArmorLayer = 'clothing' | 'inner' | 'middle' | 'outer';
export const ARMOR_LAYERS: ArmorLayer[] = ['clothing', 'inner', 'middle', 'outer'];
export const ARMOR_LAYER_LABELS: Record<ArmorLayer, string> = {
  clothing: 'Clothing', inner: 'Inner Armor', middle: 'Middle Armor', outer: 'Outer Armor',
};
export interface LoadoutSet {
  mainHand: string; offhand: string; back1: string; back2: string; back3: string; hips4: string; hips5: string;
}
export interface InventoryItem { id: string; name: string; quantity: number; weight: number; }

export interface WeaponHead { category: string; subType: string; }
export interface Weapon {
  id: string;
  name: string;
  classification: 'simple' | 'martial';
  handleType: 'polearm' | 'standard' | 'sword';
  handleSize: string;
  heads: WeaponHead[];
  handedness: 'small' | '1h' | '2h' | '1h2h';
  weight: 'regular' | 'heavy';
  linkedProficiencyId?: string;
  advancedMode?: boolean;
  attackModOverride?: number;
  currentGrip?: '1h' | '2h';
}

export interface AbilityEntry {
  id: string; name: string; description: string;
  /** Set when this ability was taken from a tree */
  treeId?: string;
  /** The specific ability id within the tree */
  treeAbilityId?: string;
}

export type LightsaberHiltType = 'single' | 'shoto' | 'double' | 'pike';
export const LIGHTSABER_HILT_LABELS: Record<LightsaberHiltType, string> = {
  single: 'Single-Blade',
  shoto: 'Shoto (Short Blade)',
  double: 'Double-Blade / Saberstaff',
  pike: 'Saber-Pike',
};
export interface Lightsaber {
  id: string;
  name: string;
  hiltType: LightsaberHiltType;
  linkedFormKey?: string;
}

// ── Ranged weapons ────────────────────────────────────────────────────────────
export type BowStyle = 'longbow' | 'shortbow' | 'recurve';
export type BowDrawWeight = 'hunting' | 'sporting' | 'war';
export type CrossbowDrawWeight = 'hand' | 'hunting' | 'war' | 'siege' | 'arbalest';

export interface Bow {
  id: string;
  name: string;
  style: BowStyle;
  drawWeight: BowDrawWeight;
  linkedProficiencyId?: string;
}

export interface Crossbow {
  id: string;
  name: string;
  drawWeight: CrossbowDrawWeight;
  linkedProficiencyId?: string;
}

export interface Character {
  id: string; cloudId?: string;
  name: string; player: string; level: number;
  race: string; bodyType: string; age: string;
  disablingCharacteristics: string; inherentCharacteristics: string;
  characterType: 'normal' | 'starwars' | 'gm';
  chosenOne: boolean; forceMasteryMode: 'auto' | 'manual'; forceOneness: boolean;
  berzerkActive: boolean; berzerkRound: number;
  bonusPoints: { attribute: number; skill: number; ability: number; proficiency: number };
  modifiers: { attributes: Record<AttributeKey, number>; skills: Record<SkillKey, number>; abilities: number };
  attributes: Record<AttributeKey, number>; skills: Record<SkillKey, number>;
  abilities: (string | AbilityEntry)[]; proficiencies: Proficiency[]; saberForms: Partial<Record<string, SaberForm>>;
  alignmentPoints: { lightSide: number; neutral: number; darkSide: number };
  hitPoints: { current: number; max: number }; stamina: { current: number; max: number };
  mana: { current: number; max: number }; maxReactions: number; maxHpTemp: number; destinyPoints: number;
  armor: Record<ArmorLayer, Record<ArmorSlot, string>>;
  injuries: { internal: string[]; external: string[] };
  loadout: { loadout1: LoadoutSet; loadout2: LoadoutSet };
  inventory: InventoryItem[]; weapons: Weapon[]; lightsabers: Lightsaber[];
  bows: Bow[]; crossbows: Crossbow[];
  notes: string; freePicksUsed: number;
  gmModeIncreases: { attributes: Record<string, number>; skills: Record<string, number>; proficiencies: Record<string, number> };
}
