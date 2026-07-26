import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Sparkles, Users, Skull } from 'lucide-react';
import { FormDuelBonuses } from './formBonuses';

interface Props {
  bonuses: FormDuelBonuses;
  opponentCount: number;
  onOpponentCountChange: (n: number) => void;
  targetDSPts: number;
  onTargetDSChange: (n: number) => void;
}

export default function FormBonusesPanel({ bonuses, opponentCount, onOpponentCountChange, targetDSPts, onTargetDSChange }: Props) {
  if (bonuses.effLevel === 0) return null;

  return (
    <section className="border-b border-border">
      <div className="px-4 py-3 space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
          <span className="text-xs font-semibold text-foreground">Form Bonuses</span>
          <Badge variant="outline" className="text-[10px]">Lvl {bonuses.effLevel}</Badge>

          {/* Opponent count input */}
          {bonuses.usesOpponentCount && (
            <div className="flex items-center gap-1.5 ml-auto">
              <Users className="h-3 w-3 text-muted-foreground" />
              <span className="text-[10px] text-muted-foreground"># Opponents:</span>
              <Input
                type="number"
                min={1}
                max={10}
                value={opponentCount}
                onChange={(e) => onOpponentCountChange(Math.max(1, parseInt(e.target.value) || 1))}
                className="h-6 w-12 text-xs text-center px-1"
              />
            </div>
          )}

          {/* DS points input (Vaapad) */}
          {bonuses.usesDSInput && (
            <div className="flex items-center gap-1.5">
              <Skull className="h-3 w-3 text-muted-foreground" />
              <span className="text-[10px] text-muted-foreground">Target DS:</span>
              <Input
                type="number"
                min={0}
                value={targetDSPts}
                onChange={(e) => onTargetDSChange(Math.max(0, parseInt(e.target.value) || 0))}
                className="h-6 w-14 text-xs text-center px-1"
              />
            </div>
          )}
        </div>

        {/* Perk badges */}
        <div className="flex flex-wrap gap-1">
          {bonuses.perks.map((p, i) => (
            <Badge
              key={i}
              variant="secondary"
              className={`text-[10px] font-normal ${p.startsWith('−') || p.startsWith('-') || p.includes('Cannot') ? 'bg-destructive/10 text-destructive border-destructive/20' : ''}`}
            >
              {p}
            </Badge>
          ))}
        </div>

        {/* Summary callouts for key mechanical bonuses */}
        <div className="flex flex-wrap gap-3 text-[10px]">
          {bonuses.flatDefensePoints > 0 && (
            <span className="text-primary font-medium">🛡 +{bonuses.flatDefensePoints} bonus defense pts</span>
          )}
          {bonuses.noConsecutivePenalty && (
            <span className="text-primary font-medium">⚔ No consecutive penalty</span>
          )}
          {bonuses.atkDieBonus !== 0 && (
            <span className="text-primary font-medium">⚔ {bonuses.atkDieBonus > 0 ? '+' : ''}{bonuses.atkDieBonus}/attack die</span>
          )}
          {bonuses.defDieBonus !== 0 && (
            <span className="text-destructive font-medium">🛡 {bonuses.defDieBonus}/defense die</span>
          )}
          {bonuses.counterattackCost < 3 && (
            <span className="text-primary font-medium">↩ Counterattack: −{bonuses.counterattackCost}/die</span>
          )}
          {bonuses.allRegionsDefended && (
            <span className="text-primary font-medium">🛡 Defense covers ALL regions</span>
          )}
        </div>
      </div>
    </section>
  );
}
