import { Character } from '../../types/character';
import { SABER_FORMS } from '../../utils/saberForms';

/** Computed dueling bonuses for the active form + level */
export interface FormDuelBonuses {
  formKey: string;
  formName: string;
  effLevel: number; // 0-3

  // Attack modifiers
  noConsecutivePenalty: boolean; // Makashi: no same-location penalty
  atkDieBonus: number;          // Juyo: +1 per attack die
  defDieBonus: number;          // Juyo: -1 per defense die

  // Defense bonuses
  flatDefensePoints: number;    // Soresu/DjemSo flat bonus pts
  autoDefendTorso: boolean;     // Soresu: torso always defended
  autoDefendSlots: number;      // Soresu Lvl1: 1, Lvl2: 2, Lvl3: all(5)
  allRegionsDefended: boolean;  // Soresu Lvl3: defense dice cover all regions

  // Counterattack cost override
  counterattackCost: number;    // default 3, DjemSo Lvl2: 2, Lvl3: 1

  // Perk callouts (text badges)
  perks: string[];

  // Does this form use opponent count?
  usesOpponentCount: boolean;
  // Does this form use DS points input?
  usesDSInput: boolean;
}

export function getFormDuelBonuses(
  character: Character,
  formKey: string,
  opponentCount: number,
  targetDSPts: number,
): FormDuelBonuses {
  const def = SABER_FORMS.find(f => f.key === formKey);
  const form = character.saberForms[formKey];
  if (!def || !form) {
    return emptyBonuses(formKey);
  }

  const onenessBonus = character.forceOneness && form.level > 0 ? 1 : 0;
  const effLevel = Math.min(3, Math.max(0, form.level + form.modifier + onenessBonus));

  const b: FormDuelBonuses = {
    formKey,
    formName: def.name,
    effLevel,
    noConsecutivePenalty: false,
    atkDieBonus: 0,
    defDieBonus: 0,
    flatDefensePoints: 0,
    autoDefendTorso: false,
    autoDefendSlots: 0,
    allRegionsDefended: false,
    counterattackCost: 3,
    perks: [],
    usesOpponentCount: false,
    usesDSInput: false,
  };

  if (effLevel === 0) return b;

  switch (formKey) {
    case 'form1': // Shii-Cho
      b.usesOpponentCount = true;
      b.perks.push('Can target/defend vs extra opponents free');
      if (opponentCount > 1) {
        const extraOps = opponentCount - 1;
        const maxExtra = effLevel === 1 ? 99 : effLevel === 2 ? 3 : 4;
        const bonusDice = Math.min(extraOps, maxExtra) * effLevel;
        b.perks.push(`+${effLevel}d6 per extra opponent (${Math.min(extraOps, maxExtra)} extra = +${bonusDice}d6)`);
      }
      break;

    case 'form2': // Makashi
      b.noConsecutivePenalty = true;
      b.usesOpponentCount = true;
      b.perks.push('No same-location penalty');
      if (opponentCount === 1) {
        const bonusDice = effLevel === 1 ? 1 : effLevel === 2 ? 4 : 6;
        b.perks.push(`+${bonusDice}d6 vs single opponent`);
      }
      if (effLevel >= 2) b.perks.push('Light match = +4 successes (1 STA)');
      if (effLevel >= 3) b.perks.push('Can use Counterdefense');
      break;

    case 'form3': // Soresu
      b.autoDefendTorso = true;
      b.perks.push('Reaction to defend ally\'s region');
      if (effLevel === 1) {
        b.flatDefensePoints = 2;
        b.autoDefendSlots = 1; // torso + 1
        b.perks.push('Auto-defend Torso +1 region');
        b.perks.push('+2 bonus defense pts');
      } else if (effLevel === 2) {
        b.flatDefensePoints = 5;
        b.autoDefendSlots = 2; // torso + 2
        b.perks.push('Auto-defend Torso +2 regions');
        b.perks.push('+5 bonus defense pts');
      } else if (effLevel >= 3) {
        b.flatDefensePoints = 10;
        b.autoDefendSlots = 5; // all
        b.allRegionsDefended = true;
        b.perks.push('All regions defended');
        b.perks.push('+10 bonus defense pts');
      }
      break;

    case 'form4': // Ataru
      b.perks.push('Must use Acrobatics for combat');
      if (effLevel >= 2) b.perks.push('Advantage on Acrobatics; side-step');
      if (effLevel >= 3) b.perks.push('Adv 2 Acrobatics; −1 pt from each enemy die');
      break;

    case 'form5': // Djem So
      b.perks.push('STR ×2; must use STR');
      if (effLevel >= 1) b.perks.push('May react to counterattack');
      if (effLevel >= 2) {
        b.flatDefensePoints = 2;
        b.counterattackCost = 2;
        b.perks.push('+2 bonus defense pts');
        b.perks.push('Counterattack cost: −2/die');
        b.perks.push('May use Power Attack');
      }
      if (effLevel >= 3) {
        b.flatDefensePoints = 5;
        b.counterattackCost = 1;
        // override the lvl2 perks
        b.perks = b.perks.filter(p => !p.includes('Counterattack cost: −2') && !p.includes('+2 bonus'));
        b.perks.push('+5 bonus defense pts');
        b.perks.push('Counterattack cost: −1/die');
        b.perks.push('Power Attacks can\'t be braced');
      }
      break;

    case 'form6': // Niman
      b.perks.push('Off-hand free for other actions');
      if (effLevel >= 2) b.perks.push('May dual wield (Jar\'Kai)');
      if (effLevel >= 3) b.perks.push('Channel Force through sabers');
      break;

    case 'form7': // Juyo
      b.atkDieBonus = 1;
      b.defDieBonus = -1;
      b.usesOpponentCount = true;
      b.perks.push('+1 pt to all attack dice');
      b.perks.push('−1 pt to all defense dice');
      b.perks.push('Cannot spend FP on defense');
      if (opponentCount === 1) {
        const bonusDice = effLevel === 1 ? 1 : effLevel === 2 ? 2 : 3;
        b.perks.push(`+${bonusDice}d6 vs single opponent`);
      }
      break;

    case 'form8': // Vaapad
      b.usesDSInput = true;
      b.usesOpponentCount = true;
      const dsBonus = Math.floor(targetDSPts / 25);
      if (dsBonus > 0) b.perks.push(`+${dsBonus}d6 from target DS (${targetDSPts} pts)`);
      b.perks.push('Costs 1 FP/turn');
      if (opponentCount === 1) {
        const bonusDice = effLevel === 1 ? 1 : effLevel === 2 ? 2 : 3;
        b.perks.push(`+${bonusDice}d6 vs single opponent`);
      }
      if (effLevel >= 3) b.perks.push('Targeting self for DS: −1 DS pt/round');
      break;
  }

  return b;
}

function emptyBonuses(formKey: string): FormDuelBonuses {
  return {
    formKey, formName: '', effLevel: 0,
    noConsecutivePenalty: false, atkDieBonus: 0, defDieBonus: 0,
    flatDefensePoints: 0, autoDefendTorso: false, autoDefendSlots: 0,
    allRegionsDefended: false, counterattackCost: 3, perks: [],
    usesOpponentCount: false, usesDSInput: false,
  };
}
