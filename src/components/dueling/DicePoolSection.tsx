import { Character } from '../../types/character';
import { SABER_FORMS } from '../../utils/saberForms';
import { getSaberFormDice } from '../../utils/mechanics';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Swords, Dice3, RotateCcw } from 'lucide-react';
import { DuelDie } from './types';

interface Props {
  character: Character;
  activeFormKey: string | null;
  onFormChange: (key: string) => void;
  rolled: boolean;
  trayDice: DuelDie[];
  assignedCount: number;
  selectedDieId: string | null;
  onSelectDie: (id: string) => void;
  onRoll: () => void;
  onReRoll: () => void;
  poolSize: number;
}

export default function DicePoolSection({
  character, activeFormKey, onFormChange, rolled, trayDice, assignedCount,
  selectedDieId, onSelectDie, onRoll, onReRoll, poolSize,
}: Props) {
  const learnedForms = SABER_FORMS.filter(f => {
    const sf = character.saberForms[f.key];
    return sf && sf.level > 0;
  });

  const activeDef = activeFormKey ? SABER_FORMS.find(f => f.key === activeFormKey) : null;
  const activeForm = activeFormKey ? character.saberForms[activeFormKey] : null;

  // Form perks
  const perks: string[] = [];
  if (activeDef && activeForm) {
    const lvlIdx = Math.min(3, Math.max(0, activeForm.level + activeForm.modifier + (character.forceOneness ? 1 : 0))) - 1;
    if (lvlIdx >= 0 && activeDef.levels[lvlIdx]) {
      perks.push(activeDef.levels[lvlIdx].description);
    }
    if (activeDef.doublesPhysical) perks.unshift('STR ×2');
    if (activeDef.drawback) perks.push(`⚠ ${activeDef.drawback}`);
  }

  return (
    <section className="border-b border-border">
      <div className="px-4 py-4 space-y-3">
        {/* Header row */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <Swords className="h-4 w-4 text-primary" />
            <span className="font-semibold text-foreground text-sm">Lightsaber Dueling</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Form:</span>
            {learnedForms.length > 0 ? (
              <Select value={activeFormKey ?? ''} onValueChange={onFormChange}>
                <SelectTrigger className="h-7 text-xs w-[180px]">
                  <SelectValue placeholder="Select form" />
                </SelectTrigger>
                <SelectContent>
                  {learnedForms.map(f => (
                    <SelectItem key={f.key} value={f.key}>{f.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <span className="text-xs text-muted-foreground italic">No forms learned</span>
            )}
          </div>
        </div>

        {/* Pool info + roll buttons */}
        {activeFormKey && (
          <div className="flex items-start gap-4 flex-wrap">
            <div className="flex flex-col items-center bg-card border border-border rounded-lg px-4 py-2 min-w-[64px]">
              <span className="text-2xl font-bold text-foreground">{poolSize}</span>
              <span className="text-[10px] text-muted-foreground">Pool Size</span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap gap-1">
                {perks.map((p, i) => (
                  <Badge key={i} variant="secondary" className="text-[10px] font-normal">{p}</Badge>
                ))}
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              {!rolled ? (
                <Button size="sm" onClick={onRoll} disabled={poolSize <= 0}>
                  <Dice3 className="h-3.5 w-3.5 mr-1.5" />
                  Roll {poolSize}d6
                </Button>
              ) : (
                <Button size="sm" variant="outline" onClick={onReRoll}>
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                  Re-Roll
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Dice Tray */}
        {rolled && (
          <div className="pt-2 border-t border-border/50">
            <p className="text-[10px] text-muted-foreground uppercase mb-1.5 tracking-wide">
              Dice Tray — tap a die, then tap a region slot
            </p>
            <div className="flex flex-wrap gap-1.5 items-center">
              {trayDice.map(d => {
                const isSelected = selectedDieId === d.id;
                return (
                  <button
                    key={d.id}
                    onClick={() => onSelectDie(d.id)}
                    className={`w-9 h-9 rounded flex items-center justify-center text-sm font-bold transition-all
                      ${isSelected
                        ? 'bg-primary text-primary-foreground ring-2 ring-primary/40 scale-110'
                        : 'bg-primary/10 border border-primary/30 text-foreground hover:bg-primary/20'
                      }
                      ${d.source === 'charge' ? 'border-amber-500/50' : ''}
                      ${d.source === 'brace' ? 'border-emerald-500/50' : ''}
                    `}
                  >
                    {d.value}
                  </button>
                );
              })}
              {trayDice.length === 0 && (
                <span className="text-xs text-muted-foreground italic">All dice assigned</span>
              )}
              <span className="text-[10px] text-muted-foreground ml-2">
                {trayDice.length} in tray · {assignedCount} assigned
              </span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
