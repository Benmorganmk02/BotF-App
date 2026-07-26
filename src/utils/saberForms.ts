export interface SaberFormDef {
  key: string; name: string;
  physicalDefault: 'str' | 'dex'; mentalDefault: 'wis' | 'int';
  physicalLocked?: 'str' | 'dex'; mentalLocked?: 'wis' | 'int';
  doublesPhysical?: boolean;
  drawback?: string;
  levels: { baseDice: number; description: string }[];
}

export const SABER_FORMS: SaberFormDef[] = [
  {
    key: 'form1', name: 'Form I — Shii-Cho',
    physicalDefault: 'str', mentalDefault: 'wis',
    levels: [
      { baseDice: 1, description: '+1d6 base; +1d6 when targeted by >1 opponent' },
      { baseDice: 2, description: '+2d6 base; +2d6 per opponent above 1 (max 3 extra)' },
      { baseDice: 3, description: '+3d6 base; +3d6 per opponent above 1 (max 4 extra)' },
    ],
  },
  {
    key: 'form2', name: 'Form II — Makashi',
    physicalDefault: 'dex', physicalLocked: 'dex', mentalDefault: 'int', mentalLocked: 'int',
    levels: [
      { baseDice: 1, description: '+1d6 base; +1d6 against single opponent' },
      { baseDice: 2, description: '+2d6 base; +4d6 against single opponent' },
      { baseDice: 3, description: '+3d6 base; +6d6 vs single; advantage; can counter defense' },
    ],
  },
  {
    key: 'form3', name: 'Form III — Soresu',
    physicalDefault: 'dex', physicalLocked: 'dex', mentalDefault: 'wis', mentalLocked: 'wis',
    levels: [
      { baseDice: 1, description: '+1d6 base; guaranteed 1 defense success; advantage on 2 dice' },
      { baseDice: 2, description: '+2d6 base; guaranteed 2 successes; advantage on 5 dice' },
      { baseDice: 3, description: '+3d6 base; guaranteed 3 successes; advantage on 10 dice (Ultimate Defense)' },
    ],
  },
  {
    key: 'form4', name: 'Form IV — Ataru',
    physicalDefault: 'dex', physicalLocked: 'dex', mentalDefault: 'wis',
    levels: [
      { baseDice: 1, description: '+1d6 base; must use Acrobatics assist for all combat rolls' },
      { baseDice: 2, description: '+2d6 base; Adv (Lvl 1) on Acrobatics; +1 challenge to be hit' },
      { baseDice: 3, description: '+3d6 base; Adv (Lvl 2) on Acrobatics; +1 challenge to be hit (Acrobatic Mastery)' },
    ],
  },
  {
    key: 'form5', name: 'Form V — Djem So/Shien',
    physicalDefault: 'str', physicalLocked: 'str', mentalDefault: 'wis',
    doublesPhysical: true,
    levels: [
      { baseDice: 1, description: '+1d6 base; STR doubled; may react to counterattack' },
      { baseDice: 2, description: '+2d6 base; adv on 2 defense dice; power attacks' },
      { baseDice: 3, description: '+3d6 base; counterattack costs 1 success; Unstoppable Power Attacks' },
    ],
  },
  {
    key: 'form6', name: 'Form VI — Niman',
    physicalDefault: 'dex', mentalDefault: 'wis',
    levels: [
      { baseDice: 1, description: '+1d6 base; off-hand free for other actions' },
      { baseDice: 2, description: "+2d6 base; may dual wield (Jar'Kai)" },
      { baseDice: 3, description: '+3d6 base; channel Force through sabers (Force Channeling)' },
    ],
  },
  {
    key: 'form7', name: 'Form VII — Juyo',
    physicalDefault: 'str', mentalDefault: 'int',
    drawback: 'Permanent advantage on attacks vs you. Cannot spend FP on defense. Disadvantage on defensive Force rolls.',
    levels: [
      { baseDice: 2, description: '+2d6 base; +1d6 against one opponent' },
      { baseDice: 4, description: '+4d6 base; +2d6 against one opponent' },
      { baseDice: 6, description: '+6d6 base; +3d6 against one opponent (Unstoppable Fury)' },
    ],
  },
  {
    key: 'form8', name: 'Form VII — Vaapad',
    physicalDefault: 'dex', mentalDefault: 'wis',
    levels: [
      { baseDice: 2, description: '+2d6 base; +1d6 per 25 DS pts of target; costs 1 FP/turn' },
      { baseDice: 4, description: '+4d6 base; same DS mechanics' },
      { baseDice: 6, description: '+6d6 base; targeting self for DS: LOSE 1 DS pt/round (Dark Side Mastery)' },
    ],
  },
];
