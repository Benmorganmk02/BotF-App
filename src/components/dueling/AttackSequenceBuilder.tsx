import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, X, ArrowUp, ArrowDown, Swords } from 'lucide-react';
import {
  DuelDie, DuelRegion, AttackSequence, AttackType, DUEL_REGIONS,
  getConsecutivePenalty, calcSequencePoints, calcSequenceRawPoints, createSequenceId,
} from './types';

interface Props {
  sequences: AttackSequence[];
  dice: DuelDie[];
  trayDiceIds: string[];
  selectedDieId: string | null;
  disengaged: boolean;
  noConsecutivePenalty: boolean;
  atkDieBonus: number;
  onAddSequence: (seq: AttackSequence) => void;
  onRemoveSequence: (seqId: string) => void;
  onReorder: (seqId: string, direction: 'up' | 'down') => void;
  onAssignDie: (seqId: string) => void;
  onUnassignDie: (seqId: string, dieId: string) => void;
}

function NewSequenceForm({ onAdd }: { onAdd: (region: DuelRegion, type: AttackType) => void }) {
  const [region, setRegion] = useState<DuelRegion | ''>('');
  const [attackType, setAttackType] = useState<AttackType | ''>('');

  const handleAdd = () => {
    if (!region || !attackType) return;
    onAdd(region, attackType);
    setRegion('');
    setAttackType('');
  };

  return (
    <div className="flex items-center gap-2 flex-wrap bg-muted/30 border border-dashed border-border rounded-lg p-2.5">
      <Select value={region} onValueChange={(v) => setRegion(v as DuelRegion)}>
        <SelectTrigger className="h-7 text-xs w-[110px]">
          <SelectValue placeholder="Region" />
        </SelectTrigger>
        <SelectContent>
          {DUEL_REGIONS.map(r => (
            <SelectItem key={r.key} value={r.key}>{r.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={attackType} onValueChange={(v) => setAttackType(v as AttackType)}>
        <SelectTrigger className="h-7 text-xs w-[100px]">
          <SelectValue placeholder="Type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="light">Light</SelectItem>
          <SelectItem value="heavy">Heavy</SelectItem>
        </SelectContent>
      </Select>
      <Button size="sm" className="h-7 text-xs px-2" onClick={handleAdd} disabled={!region || !attackType}>
        <Plus className="h-3 w-3 mr-1" /> Add
      </Button>
    </div>
  );
}

interface SeqRowProps {
  seq: AttackSequence;
  index: number;
  total: number;
  dice: DuelDie[];
  penalty: number;
  atkDieBonus: number;
  selectedDieId: string | null;
  trayDiceIds: string[];
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onAssignDie: () => void;
  onUnassignDie: (dieId: string) => void;
}

function SequenceRow({
  seq, index, total, dice, penalty, atkDieBonus, selectedDieId, trayDiceIds,
  onRemove, onMoveUp, onMoveDown, onAssignDie, onUnassignDie,
}: SeqRowProps) {
  const regionLabel = DUEL_REGIONS.find(r => r.key === seq.region)?.label ?? seq.region;
  const cap = seq.charged ? 5 : (seq.attackType === 'heavy' ? 3 : 3);
  const minDice = seq.attackType === 'heavy' ? 3 : 0;
  const canAssign = selectedDieId && trayDiceIds.includes(selectedDieId) && seq.diceIds.length < cap;
  const rawPts = calcSequenceRawPoints(dice, seq, atkDieBonus);
  const effPts = calcSequencePoints(dice, seq, penalty, atkDieBonus);
  const hasPenalty = penalty > 0 && seq.diceIds.length > 0;
  const needsMore = seq.attackType === 'heavy' && seq.diceIds.length < minDice;

  return (
    <div className={`bg-card border rounded-lg p-3 flex items-center gap-2 flex-wrap
      ${hasPenalty ? 'border-amber-500/40' : 'border-border'}
    `}>
      {/* Sequence number */}
      <span className="text-xs font-bold text-muted-foreground w-5 shrink-0">{index + 1}</span>

      {/* Region badge */}
      <Badge variant="secondary" className="text-[10px]">{regionLabel}</Badge>

      {/* Attack type badge */}
      <Badge className={`text-[10px] ${seq.attackType === 'heavy'
        ? 'bg-destructive/20 text-destructive border-destructive/30'
        : 'bg-primary/20 text-primary border-primary/30'
      }`}>
        {seq.attackType === 'heavy' ? 'Heavy' : 'Light'}
      </Badge>

      {/* Dice chips */}
      <div className="flex items-center gap-1 flex-1 min-w-0 flex-wrap">
        {seq.diceIds.map(id => {
          const d = dice.find(dd => dd.id === id);
          if (!d) return null;
          return (
            <button
              key={id}
              onClick={() => onUnassignDie(id)}
              title="Return to tray"
              className="w-8 h-8 rounded text-xs font-bold flex items-center justify-center bg-primary/15 border border-primary/30 text-foreground hover:bg-destructive/20 hover:border-destructive/40 transition-colors"
            >
              {d.value + d.pointModifier > d.value ? `${d.value}+${d.pointModifier}` : d.value + d.pointModifier < d.value ? d.value : d.value}
            </button>
          );
        })}
        {/* Placeholder for tapping to add */}
        {canAssign && (
          <button
            onClick={onAssignDie}
            className="w-8 h-8 rounded border-2 border-dashed border-primary/40 text-primary/60 text-xs flex items-center justify-center hover:bg-primary/10 transition-colors"
          >
            +
          </button>
        )}
        {needsMore && (
          <span className="text-[10px] text-destructive italic">needs {minDice - seq.diceIds.length} more die{minDice - seq.diceIds.length > 1 ? '' : ''}</span>
        )}
      </div>

      {/* Points total */}
      {seq.diceIds.length > 0 && (
        <div className="text-[10px] text-right shrink-0">
          {hasPenalty ? (
            <span>
              <span className="line-through text-muted-foreground mr-1">{rawPts}</span>
              <span className="font-semibold text-foreground">= {effPts}</span>
              <span className="text-amber-400 ml-1">(−{penalty}/die)</span>
            </span>
          ) : (
            <span className="font-semibold text-foreground">= {effPts} pts</span>
          )}
        </div>
      )}

      {/* Reorder + delete */}
      <div className="flex items-center gap-0.5 shrink-0">
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onMoveUp} disabled={index === 0}>
          <ArrowUp className="h-3 w-3" />
        </Button>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onMoveDown} disabled={index === total - 1}>
          <ArrowDown className="h-3 w-3" />
        </Button>
        <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-destructive" onClick={onRemove}>
          <X className="h-3 w-3" />
        </Button>
      </div>
    </div>
  );
}

export default function AttackSequenceBuilder({
  sequences, dice, trayDiceIds, selectedDieId, disengaged,
  noConsecutivePenalty, atkDieBonus,
  onAddSequence, onRemoveSequence, onReorder, onAssignDie, onUnassignDie,
}: Props) {
  const handleAddNew = (region: DuelRegion, attackType: AttackType) => {
    onAddSequence({
      id: createSequenceId(),
      region,
      attackType,
      diceIds: [],
      charged: false,
    });
  };

  return (
    <div>
      <p className="text-xs font-semibold text-foreground mb-2 flex items-center gap-1.5">
        <Swords className="h-3.5 w-3.5 text-primary" /> Attack Sequences
      </p>
      {disengaged && (
        <div className="mb-2 text-xs text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded px-3 py-1.5">
          ⚠ Disengaged — all attacks nullified this round
        </div>
      )}
      <div className="space-y-2 mb-2">
        {sequences.map((seq, i) => {
          const penalty = noConsecutivePenalty ? 0 : getConsecutivePenalty(sequences, i);
          return (
            <SequenceRow
              key={seq.id}
              seq={seq}
              index={i}
              total={sequences.length}
              dice={dice}
              penalty={penalty}
              atkDieBonus={atkDieBonus}
              selectedDieId={selectedDieId}
              trayDiceIds={trayDiceIds}
              onRemove={() => onRemoveSequence(seq.id)}
              onMoveUp={() => onReorder(seq.id, 'up')}
              onMoveDown={() => onReorder(seq.id, 'down')}
              onAssignDie={() => onAssignDie(seq.id)}
              onUnassignDie={(dieId) => onUnassignDie(seq.id, dieId)}
            />
          );
        })}
      </div>
      {!disengaged && <NewSequenceForm onAdd={handleAddNew} />}
    </div>
  );
}
