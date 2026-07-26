export type DominantType = 'light' | 'dark' | 'neutral' | 'balanced' | 'none';
export interface AlignmentStatus {
  dominantType: DominantType; label: string; isBalanced: boolean;
  bonusesActive: boolean; highestValue: number;
}

export function getAlignmentStatus(light: number, neutral: number, dark: number): AlignmentStatus {
  const total = light + neutral + dark;
  const highestValue = Math.max(light, neutral, dark);

  if (total === 0) return { dominantType: 'balanced', label: 'Balanced', isBalanced: true, bonusesActive: true, highestValue: 0 };

  const avg = total / 3;
  const isBalanced =
    Math.abs(light - avg) <= avg * 0.1 &&
    Math.abs(neutral - avg) <= avg * 0.1 &&
    Math.abs(dark - avg) <= avg * 0.1;

  if (isBalanced) return { dominantType: 'balanced', label: 'Balanced', isBalanced: true, bonusesActive: true, highestValue };

  const numAtMax = [light, neutral, dark].filter(v => v === highestValue).length;
  if (numAtMax > 1) return { dominantType: 'none', label: 'Conflicted', isBalanced: false, bonusesActive: false, highestValue };

  const bonusesActive = highestValue >= 50;
  if (highestValue === light) return { dominantType: 'light', label: 'Leaning Light Side', isBalanced: false, bonusesActive, highestValue };
  if (highestValue === dark) return { dominantType: 'dark', label: 'Leaning Dark Side', isBalanced: false, bonusesActive, highestValue };
  return { dominantType: 'neutral', label: 'Leaning Neutral', isBalanced: false, bonusesActive, highestValue };
}
