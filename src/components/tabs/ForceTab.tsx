import { useChar } from '../../context/CharacterContext';
import { getAvailProfPts } from '../../utils/mechanics';
import ProficiencyCard from '../sheet/ProficiencyCard';
import SaberFormsSection from './SaberFormsSection';
import { Zap } from 'lucide-react';

export default function ForceTab() {
  const { character: c } = useChar();
  const avail = getAvailProfPts(c);
  const isGM = c.characterType === 'gm';

  // Force Mastery first, then BAMS schools
  const forceProfs = c.proficiencies
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => !!p.isForceSchool)
    .sort((a, b) => (b.p.isForceMastery ? 1 : 0) - (a.p.isForceMastery ? 1 : 0));

  return (
    <div className="p-4 space-y-5">
      <div className="flex items-center gap-2">
        <Zap className="h-4 w-4 text-primary" />
        <div>
          <p className="text-sm font-semibold">Force Proficiencies</p>
          <p className="text-xs text-muted-foreground">{isGM ? '∞ pts' : `${avail} pts available`}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {forceProfs.map(({ p, i }) => (
          <ProficiencyCard key={p.id} prof={p} index={i} />
        ))}
      </div>

      <SaberFormsSection />
    </div>
  );
}
