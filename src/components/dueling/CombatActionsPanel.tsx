import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

interface ActionCardProps {
  name: string;
  description: string;
  buttonLabel?: string;
  onUse?: () => void;
  disabled?: boolean;
  disabledReason?: string;
}

function ActionCard({ name, description, buttonLabel, onUse, disabled, disabledReason }: ActionCardProps) {
  return (
    <div className="bg-card border border-border rounded-lg p-3 flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-xs font-medium text-foreground">{name}</p>
        <p className="text-[10px] text-muted-foreground leading-relaxed">{description}</p>
        {disabled && disabledReason && (
          <p className="text-[9px] text-amber-400 mt-0.5">{disabledReason}</p>
        )}
      </div>
      {buttonLabel && onUse && (
        <Button size="sm" className="h-6 text-[10px] px-2 shrink-0" onClick={onUse} disabled={disabled}>
          {buttonLabel}
        </Button>
      )}
    </div>
  );
}

interface Props {
  reactionsUsed: number;
  maxReactions: number;
  hasDefenseDice: boolean;
  hasSequences: boolean;
  disengaged: boolean;
  chargeUsed: boolean;
  counterattackCost: number;
  onCounterattack: () => void;
  onCounterdefense: () => void;
  onCharge: () => void;
  onBrace: () => void;
  onDisengage: () => void;
}

export default function CombatActionsPanel({
  reactionsUsed, maxReactions, hasDefenseDice, hasSequences, disengaged, chargeUsed,
  counterattackCost,
  onCounterattack, onCounterdefense, onCharge, onBrace, onDisengage,
}: Props) {
  const [open, setOpen] = useState(true);
  const reactionsLeft = maxReactions - reactionsUsed;

  return (
    <section>
      <div className="px-4 py-4">
        <Collapsible open={open} onOpenChange={setOpen}>
          <CollapsibleTrigger className="flex items-center justify-between w-full mb-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">Combat Actions</span>
              <span className="text-[10px] text-muted-foreground">
                ({reactionsLeft}/{maxReactions} reactions left)
              </span>
            </div>
            <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <ActionCard
                name="Counterattack"
                description={`1 reaction, −${counterattackCost} pts/die. Move a defense die → creates a new attack sequence.${counterattackCost < 3 ? ' (Form bonus!)' : ''}`}
                buttonLabel="Use"
                onUse={onCounterattack}
                disabled={reactionsLeft <= 0 || !hasDefenseDice}
                disabledReason={reactionsLeft <= 0 ? 'No reactions left' : !hasDefenseDice ? 'No defense dice placed' : undefined}
              />
              <ActionCard
                name="Counterdefense"
                description="1 reaction, −1 pt/die. Move a die from last attack sequence → defense on that region."
                buttonLabel="Use"
                onUse={onCounterdefense}
                disabled={reactionsLeft <= 0 || !hasSequences}
                disabledReason={reactionsLeft <= 0 ? 'No reactions left' : !hasSequences ? 'No attack sequences' : undefined}
              />
              <ActionCard
                name="Charge Attack"
                description="+2d6 to one attack sequence (raises max to 5). Requires close range. Can be braced."
                buttonLabel="Use"
                onUse={onCharge}
                disabled={chargeUsed}
                disabledReason={chargeUsed ? 'Already used this round' : undefined}
              />
              <ActionCard
                name="Bracing"
                description="+1d6 +1 pt to one defense slot vs a charge attack."
                buttonLabel="Use"
                onUse={onBrace}
              />
              <ActionCard
                name="Disengage"
                description="Step back. Avoids all incoming attacks but nullifies all your attacks this round."
                buttonLabel={disengaged ? 'Active' : 'Use'}
                onUse={onDisengage}
                disabled={disengaged}
              />
              <ActionCard
                name="Parry → Riposte"
                description="If your attack dice value matches opponent's defense dice value: parry. Riposte costs 1 STA to instantly attack that location."
              />
              <ActionCard
                name="Light Attack"
                description="Pierces armor gaps. Cannot be parried. Restricted to Lvl 1–2 injuries. Adjacent regions only."
              />
              <ActionCard
                name="Heavy Attack"
                description="No injury level restriction. Must use all 3 dice in a single sequence. Can target any region."
              />
              <ActionCard
                name="Body Attack"
                description="Grappling / Unarmed / Stagger / Pushback / Prone. Does no damage — inflicts debuff statuses."
              />
              <ActionCard
                name="Power Attack"
                description="A charge attack usable in melee range. Must use reaction on prior turn and roll the 2d6 then."
              />
              <ActionCard
                name="Stagger"
                description="Removes 2 pts from remaining attacks this round. If none remain, carries to first attack next round."
              />
              <ActionCard
                name="Pushback"
                description="Forces opponent to disengage. Next attack in sequence must be at range."
              />
              <ActionCard
                name="Prone"
                description="Knocked down. Lose all remaining attacks this round. If none, lose 3d6 next round."
              />
            </div>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </section>
  );
}
