import { useChar } from '../../context/CharacterContext';
import AlignmentTriangle from './AlignmentTriangle';
import AlignmentRulesPanel from './AlignmentRulesPanel';
import ForceOnenessPanel from './ForceOnenessPanel';
import { getAlignmentStatus } from '../../utils/alignment';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const ALIGNMENT_COLS = [
  { key: 'lightSide', label: 'Light' },
  { key: 'neutral',   label: 'Neutral' },
  { key: 'darkSide',  label: 'Dark' },
] as const;

export default function AlignmentSection() {
  const { character: c, setCharacter } = useChar();
  const { lightSide, neutral, darkSide } = c.alignmentPoints;
  const status = getAlignmentStatus(lightSide, neutral, darkSide);

  const set = (key: 'lightSide' | 'neutral' | 'darkSide', value: number) =>
    setCharacter(p => ({ ...p, alignmentPoints: { ...p.alignmentPoints, [key]: Math.max(0, value) } }));

  const adjust = (key: 'lightSide' | 'neutral' | 'darkSide', delta: number) =>
    set(key, c.alignmentPoints[key] + delta);

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-foreground border-b border-border pb-1">Force Alignment</h3>
      <div className="grid grid-cols-3 gap-3 text-sm">
        {ALIGNMENT_COLS.map(({ key, label }) => (
          <div key={key} className="flex flex-col items-center gap-1.5">
            <span className="text-xs font-medium text-muted-foreground">{label}</span>
            <Input
              type="number"
              min={0}
              value={c.alignmentPoints[key]}
              onChange={e => set(key, parseInt(e.target.value) || 0)}
              className="h-10 text-center text-xl font-bold w-full px-1"
            />
            <div className="flex gap-1">
              <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => adjust(key, 1)}>+</Button>
              <Button size="icon" variant="outline" className="h-6 w-6" onClick={() => adjust(key, -1)} disabled={c.alignmentPoints[key] === 0}>−</Button>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-col md:flex-row gap-3 items-start">
        <AlignmentTriangle light={lightSide} neutral={neutral} dark={darkSide} dominantType={status.dominantType} isBalanced={status.isBalanced} />
        <AlignmentRulesPanel status={status} />
      </div>
      <ForceOnenessPanel />
    </div>
  );
}
