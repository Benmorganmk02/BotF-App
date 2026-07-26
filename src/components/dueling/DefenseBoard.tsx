import { Button } from '@/components/ui/button';
import { Shield, ShieldCheck, Plus, Minus } from 'lucide-react';
import { DuelDie, DuelRegion, DUEL_REGIONS, calcDefensePoints } from './types';

interface Props {
  defense: Record<DuelRegion, string[]>;
  dice: DuelDie[];
  selectedDieId: string | null;
  trayDiceIds: string[];
  onPlaceDie: (region: DuelRegion) => void;
  onRemoveDie: (region: DuelRegion, dieId: string) => void;
  // Form bonuses
  defDieBonus: number;
  flatDefensePoints: number;
  bonusDefenseAlloc: Record<DuelRegion, number>;
  onBonusDefenseChange: (region: DuelRegion, delta: number) => void;
  autoDefendTorso: boolean;
  autoDefendRegions: DuelRegion[];
  autoDefendSlots: number;
  onToggleAutoDefend: (region: DuelRegion) => void;
  allRegionsDefended: boolean;
}

export default function DefenseBoard({
  defense, dice, selectedDieId, trayDiceIds, onPlaceDie, onRemoveDie,
  defDieBonus, flatDefensePoints, bonusDefenseAlloc, onBonusDefenseChange,
  autoDefendTorso, autoDefendRegions, autoDefendSlots, onToggleAutoDefend, allRegionsDefended,
}: Props) {
  const canPlace = selectedDieId !== null && trayDiceIds.includes(selectedDieId);
  const totalAllocated = Object.values(bonusDefenseAlloc).reduce((s, v) => s + v, 0);
  const remainingBonus = flatDefensePoints - totalAllocated;
  const hasBonusPts = flatDefensePoints > 0;
  const hasAutoDefend = autoDefendTorso || autoDefendSlots > 0;

  // Determine which regions are auto-defended
  const isAutoDefended = (region: DuelRegion): boolean => {
    if (allRegionsDefended) return true;
    if (autoDefendTorso && region === 'torso') return true;
    return autoDefendRegions.includes(region);
  };

  // Non-torso slots available for player to toggle
  const nonTorsoRegions = DUEL_REGIONS.filter(r => r.key !== 'torso');
  const maxAutoSlots = autoDefendSlots; // how many the player can pick (besides torso)
  const canToggleMore = autoDefendRegions.length < maxAutoSlots && !allRegionsDefended;

  return (
    <div>
      <p className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
        <Shield className="h-3.5 w-3.5 text-primary" /> Defense by Region
        {defDieBonus !== 0 && (
          <span className={`text-[10px] ${defDieBonus < 0 ? 'text-destructive' : 'text-primary'}`}>
            ({defDieBonus > 0 ? '+' : ''}{defDieBonus}/die from form)
          </span>
        )}
      </p>

      {/* Auto-defend region selector (Soresu) */}
      {hasAutoDefend && !allRegionsDefended && autoDefendSlots > 0 && (
        <div className="mb-2 p-2 bg-primary/5 border border-primary/20 rounded-lg">
          <p className="text-[10px] text-muted-foreground mb-1.5">
            <ShieldCheck className="h-3 w-3 inline mr-1 text-primary" />
            Auto-defend: Torso (always) + {autoDefendSlots} region{autoDefendSlots > 1 ? 's' : ''} — tap to toggle:
          </p>
          <div className="flex gap-1.5 flex-wrap">
            {nonTorsoRegions.map(r => {
              const isOn = autoDefendRegions.includes(r.key);
              return (
                <button
                  key={r.key}
                  onClick={() => onToggleAutoDefend(r.key)}
                  disabled={!isOn && !canToggleMore}
                  className={`text-[10px] px-2 py-1 rounded border transition-colors
                    ${isOn
                      ? 'bg-primary/20 border-primary/40 text-primary font-medium'
                      : 'bg-muted/30 border-border text-muted-foreground hover:bg-muted/50'
                    }
                    ${!isOn && !canToggleMore ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'}
                  `}
                >
                  {isOn ? '✓ ' : ''}{r.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {allRegionsDefended && (
        <div className="mb-2 text-[10px] text-primary bg-primary/5 border border-primary/20 rounded px-3 py-1.5">
          <ShieldCheck className="h-3 w-3 inline mr-1" /> All regions auto-defended — defense dice cover every region
        </div>
      )}

      {/* Bonus defense points distributor */}
      {hasBonusPts && (
        <div className="mb-2 p-2 bg-primary/5 border border-primary/20 rounded-lg">
          <p className="text-[10px] text-muted-foreground mb-1.5">
            Distribute +{flatDefensePoints} bonus defense pts
            <span className="ml-1 font-medium text-primary">({remainingBonus} remaining)</span>
          </p>
          <div className="flex gap-2 flex-wrap">
            {DUEL_REGIONS.map(r => (
              <div key={r.key} className="flex items-center gap-1 bg-card border border-border rounded px-2 py-1">
                <span className="text-[10px] text-muted-foreground w-12">{r.label}</span>
                <Button
                  variant="ghost" size="icon" className="h-5 w-5"
                  onClick={() => onBonusDefenseChange(r.key, -1)}
                  disabled={bonusDefenseAlloc[r.key] <= 0}
                >
                  <Minus className="h-2.5 w-2.5" />
                </Button>
                <span className="text-xs font-bold w-4 text-center text-foreground">{bonusDefenseAlloc[r.key]}</span>
                <Button
                  variant="ghost" size="icon" className="h-5 w-5"
                  onClick={() => onBonusDefenseChange(r.key, 1)}
                  disabled={remainingBonus <= 0}
                >
                  <Plus className="h-2.5 w-2.5" />
                </Button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Region defense grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
        {DUEL_REGIONS.map(r => {
          const ids = defense[r.key];
          const flatBonus = bonusDefenseAlloc[r.key];
          const pts = calcDefensePoints(dice, ids, defDieBonus, flatBonus);
          const autoD = isAutoDefended(r.key);
          return (
            <div
              key={r.key}
              onClick={() => canPlace && onPlaceDie(r.key)}
              className={`bg-card border rounded-lg p-2.5 text-center transition-colors
                ${canPlace ? 'border-dashed border-primary/40 cursor-pointer hover:bg-primary/10' : 'border-border'}
                ${autoD ? 'ring-1 ring-primary/30' : ''}
              `}
            >
              <div className="flex items-center justify-center gap-1 mb-1">
                <p className="text-[10px] text-muted-foreground">{r.label}</p>
                {autoD && <ShieldCheck className="h-3 w-3 text-primary" />}
              </div>
              <div className="flex justify-center gap-1 flex-wrap min-h-[32px] items-center">
                {ids.length === 0 && flatBonus === 0 ? (
                  <span className="text-[10px] text-muted-foreground italic">
                    {canPlace ? 'tap to place' : 'empty'}
                  </span>
                ) : (
                  ids.map(id => {
                    const d = dice.find(dd => dd.id === id);
                    if (!d) return null;
                    const val = Math.max(0, d.value + d.pointModifier + defDieBonus);
                    return (
                      <button
                        key={id}
                        onClick={(e) => { e.stopPropagation(); onRemoveDie(r.key, id); }}
                        title="Return to tray"
                        className="w-8 h-8 rounded text-xs font-bold flex items-center justify-center bg-primary/15 border border-primary/30 text-foreground hover:bg-destructive/20 hover:border-destructive/40 transition-colors"
                      >
                        {val}
                      </button>
                    );
                  })
                )}
              </div>
              {(ids.length > 0 || flatBonus > 0) && (
                <div className="mt-1">
                  <p className="text-[10px] font-semibold text-foreground">= {pts} pts</p>
                  {flatBonus > 0 && (
                    <p className="text-[9px] text-primary">(+{flatBonus} form bonus)</p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
