import { useState, useCallback, useMemo } from 'react';
import { useChar } from '../../context/CharacterContext';
import { getSaberFormDice, getReactionCount } from '../../utils/mechanics';
import { SABER_FORMS } from '../../utils/saberForms';
import { Button } from '@/components/ui/button';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import {
  DuelRegion, DuelState, AttackSequence,
  initialDuelState, emptyDefense, emptyBonusDefenseAlloc,
  createDie, createSequenceId, DUEL_REGIONS,
} from './types';
import { getFormDuelBonuses } from './formBonuses';
import DicePoolSection from './DicePoolSection';
import FormBonusesPanel from './FormBonusesPanel';
import AttackSequenceBuilder from './AttackSequenceBuilder';
import DefenseBoard from './DefenseBoard';
import CombatActionsPanel from './CombatActionsPanel';

export default function DuelingTab() {
  const { character } = useChar();
  const [state, setState] = useState<DuelState>(initialDuelState);

  const activeFormKey = useMemo(() => {
    if (state.activeFormKey) return state.activeFormKey;
    const first = SABER_FORMS.find(f => { const sf = character.saberForms[f.key]; return sf && sf.level > 0; });
    return first?.key ?? null;
  }, [state.activeFormKey, character.saberForms]);

  const poolSize = activeFormKey ? getSaberFormDice(character, activeFormKey) : 0;
  const maxReactions = getReactionCount(character);
  const trayDice = state.dice.filter(d => state.tray.includes(d.id));
  const assignedCount = state.dice.length - trayDice.length;

  // Compute form bonuses
  const bonuses = useMemo(() => {
    if (!activeFormKey) return getFormDuelBonuses(character, '', 1, 0);
    return getFormDuelBonuses(character, activeFormKey, state.opponentCount, state.targetDSPts);
  }, [character, activeFormKey, state.opponentCount, state.targetDSPts]);

  const hasDefenseDice = DUEL_REGIONS.some(r => state.defense[r.key].length > 0);
  const hasSequences = state.sequences.some(s => s.diceIds.length > 0);
  const chargeUsed = state.sequences.some(s => s.charged);

  const handleFormChange = useCallback((key: string) => {
    setState({ ...initialDuelState(), activeFormKey: key });
  }, []);

  const handleRoll = useCallback(() => {
    const dice = Array.from({ length: poolSize }, () => createDie('pool'));
    setState(prev => ({
      ...prev,
      rolled: true,
      dice,
      tray: dice.map(d => d.id),
      sequences: [],
      defense: emptyDefense(),
      selectedDieId: null,
      reactionsUsed: 0,
      disengaged: false,
      bonusDefenseAlloc: emptyBonusDefenseAlloc(),
      autoDefendRegions: [],
    }));
  }, [poolSize]);

  const handleSelectDie = useCallback((id: string) => {
    setState(prev => ({ ...prev, selectedDieId: prev.selectedDieId === id ? null : id }));
  }, []);

  // -- Opponent Count / DS Input --
  const handleOpponentCountChange = useCallback((n: number) => {
    setState(prev => ({ ...prev, opponentCount: n }));
  }, []);
  const handleTargetDSChange = useCallback((n: number) => {
    setState(prev => ({ ...prev, targetDSPts: n }));
  }, []);

  // -- Attack Sequence Handlers --
  const handleAddSequence = useCallback((seq: AttackSequence) => {
    setState(prev => ({ ...prev, sequences: [...prev.sequences, seq] }));
  }, []);

  const handleRemoveSequence = useCallback((seqId: string) => {
    setState(prev => {
      const seq = prev.sequences.find(s => s.id === seqId);
      if (!seq) return prev;
      return {
        ...prev,
        sequences: prev.sequences.filter(s => s.id !== seqId),
        tray: [...prev.tray, ...seq.diceIds],
      };
    });
  }, []);

  const handleReorder = useCallback((seqId: string, direction: 'up' | 'down') => {
    setState(prev => {
      const idx = prev.sequences.findIndex(s => s.id === seqId);
      if (idx < 0) return prev;
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= prev.sequences.length) return prev;
      const newSeqs = [...prev.sequences];
      [newSeqs[idx], newSeqs[swapIdx]] = [newSeqs[swapIdx], newSeqs[idx]];
      return { ...prev, sequences: newSeqs };
    });
  }, []);

  const handleAssignDieToSeq = useCallback((seqId: string) => {
    setState(prev => {
      if (!prev.selectedDieId || !prev.tray.includes(prev.selectedDieId)) return prev;
      const seq = prev.sequences.find(s => s.id === seqId);
      if (!seq) return prev;
      const cap = seq.charged ? 5 : 3;
      if (seq.diceIds.length >= cap) return prev;
      return {
        ...prev,
        sequences: prev.sequences.map(s => s.id === seqId ? { ...s, diceIds: [...s.diceIds, prev.selectedDieId!] } : s),
        tray: prev.tray.filter(id => id !== prev.selectedDieId),
        selectedDieId: null,
      };
    });
  }, []);

  const handleUnassignDieFromSeq = useCallback((seqId: string, dieId: string) => {
    setState(prev => ({
      ...prev,
      sequences: prev.sequences.map(s => s.id === seqId ? { ...s, diceIds: s.diceIds.filter(id => id !== dieId) } : s),
      tray: [...prev.tray, dieId],
    }));
  }, []);

  // -- Defense Handlers --
  const handleDefensePlaceDie = useCallback((region: DuelRegion) => {
    setState(prev => {
      if (!prev.selectedDieId || !prev.tray.includes(prev.selectedDieId)) return prev;
      return {
        ...prev,
        defense: { ...prev.defense, [region]: [...prev.defense[region], prev.selectedDieId] },
        tray: prev.tray.filter(id => id !== prev.selectedDieId),
        selectedDieId: null,
      };
    });
  }, []);

  const handleDefenseRemoveDie = useCallback((region: DuelRegion, dieId: string) => {
    setState(prev => ({
      ...prev,
      defense: { ...prev.defense, [region]: prev.defense[region].filter(id => id !== dieId) },
      tray: [...prev.tray, dieId],
    }));
  }, []);

  // -- Bonus Defense Allocation --
  const handleBonusDefenseChange = useCallback((region: DuelRegion, delta: number) => {
    setState(prev => {
      const current = prev.bonusDefenseAlloc[region];
      const totalAllocated = Object.values(prev.bonusDefenseAlloc).reduce((s, v) => s + v, 0);
      // Can't go below 0 or exceed total flat bonus
      const newVal = current + delta;
      if (newVal < 0) return prev;
      // We need to check against the bonuses — but we don't have them in state, so we cap via remaining
      if (delta > 0 && totalAllocated >= 99) return prev; // will be capped by UI
      return {
        ...prev,
        bonusDefenseAlloc: { ...prev.bonusDefenseAlloc, [region]: newVal },
      };
    });
  }, []);

  // -- Auto-Defend Toggle --
  const handleToggleAutoDefend = useCallback((region: DuelRegion) => {
    setState(prev => {
      const isOn = prev.autoDefendRegions.includes(region);
      if (isOn) {
        return { ...prev, autoDefendRegions: prev.autoDefendRegions.filter(r => r !== region) };
      }
      return { ...prev, autoDefendRegions: [...prev.autoDefendRegions, region] };
    });
  }, []);

  // -- Reset --
  const handleResetAll = useCallback(() => {
    setState(prev => ({
      ...prev,
      sequences: [],
      defense: emptyDefense(),
      tray: prev.dice.map(d => d.id),
      selectedDieId: null,
      disengaged: false,
      bonusDefenseAlloc: emptyBonusDefenseAlloc(),
      autoDefendRegions: [],
    }));
  }, []);

  // -- Combat Actions (with dynamic counterattack cost) --
  const handleCounterattack = useCallback(() => {
    const cost = bonuses.counterattackCost;
    setState(prev => {
      for (const r of DUEL_REGIONS) {
        const ids = prev.defense[r.key];
        if (ids.length > 0) {
          const dieId = ids[0];
          const newDice = prev.dice.map(d => d.id === dieId ? { ...d, pointModifier: d.pointModifier - cost } : d);
          const newDefense = { ...prev.defense, [r.key]: ids.filter(id => id !== dieId) };
          const newSeq: AttackSequence = { id: createSequenceId(), region: r.key, attackType: 'light', diceIds: [dieId], charged: false };
          toast.success(`Counterattack: defense die from ${r.label} → attack (−${cost} pts)`);
          return { ...prev, dice: newDice, defense: newDefense, sequences: [...prev.sequences, newSeq], reactionsUsed: prev.reactionsUsed + 1 };
        }
      }
      return prev;
    });
  }, [bonuses.counterattackCost]);

  const handleCounterdefense = useCallback(() => {
    setState(prev => {
      const lastSeq = [...prev.sequences].reverse().find(s => s.diceIds.length > 0);
      if (!lastSeq) return prev;
      const dieId = lastSeq.diceIds[lastSeq.diceIds.length - 1];
      const newDice = prev.dice.map(d => d.id === dieId ? { ...d, pointModifier: d.pointModifier - 1 } : d);
      const newSeqs = prev.sequences.map(s => s.id === lastSeq.id ? { ...s, diceIds: s.diceIds.filter(id => id !== dieId) } : s);
      const newDefense = { ...prev.defense, [lastSeq.region]: [...prev.defense[lastSeq.region], dieId] };
      toast.success(`Counterdefense: attack die → ${DUEL_REGIONS.find(r => r.key === lastSeq.region)?.label} defense (−1 pt)`);
      return { ...prev, dice: newDice, sequences: newSeqs, defense: newDefense, reactionsUsed: prev.reactionsUsed + 1 };
    });
  }, []);

  const handleCharge = useCallback(() => {
    const d1 = createDie('charge');
    const d2 = createDie('charge');
    setState(prev => {
      const lastSeq = prev.sequences[prev.sequences.length - 1];
      if (lastSeq && !lastSeq.charged) {
        toast.success(`Charge: +2d6 (${d1.value}, ${d2.value}). Seq #${prev.sequences.length} cap → 5.`);
        return {
          ...prev,
          dice: [...prev.dice, d1, d2],
          tray: [...prev.tray, d1.id, d2.id],
          sequences: prev.sequences.map((s, i) => i === prev.sequences.length - 1 ? { ...s, charged: true } : s),
        };
      }
      toast.success(`Charge: +2d6 (${d1.value}, ${d2.value}) added to tray.`);
      return { ...prev, dice: [...prev.dice, d1, d2], tray: [...prev.tray, d1.id, d2.id] };
    });
  }, []);

  const handleBrace = useCallback(() => {
    const d = createDie('brace', 1);
    toast.success(`Bracing: +1d6 (${d.value} + 1 = ${d.value + 1} pts). Place in defense.`);
    setState(prev => ({ ...prev, dice: [...prev.dice, d], tray: [...prev.tray, d.id] }));
  }, []);

  const handleDisengage = useCallback(() => {
    setState(prev => {
      const returnedIds: string[] = [];
      prev.sequences.forEach(s => returnedIds.push(...s.diceIds));
      toast.info('Disengaged — all attack sequences cleared.');
      return { ...prev, sequences: [], tray: [...prev.tray, ...returnedIds], disengaged: true };
    });
  }, []);

  return (
    <div className="space-y-0">
      <DicePoolSection
        character={character}
        activeFormKey={activeFormKey}
        onFormChange={handleFormChange}
        rolled={state.rolled}
        trayDice={trayDice}
        assignedCount={assignedCount}
        selectedDieId={state.selectedDieId}
        onSelectDie={handleSelectDie}
        onRoll={handleRoll}
        onReRoll={handleRoll}
        poolSize={poolSize}
      />
      {activeFormKey && bonuses.effLevel > 0 && (
        <FormBonusesPanel
          bonuses={bonuses}
          opponentCount={state.opponentCount}
          onOpponentCountChange={handleOpponentCountChange}
          targetDSPts={state.targetDSPts}
          onTargetDSChange={handleTargetDSChange}
        />
      )}
      {state.rolled && (
        <>
          <section className="border-b border-border">
            <div className="px-4 py-4 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">Dice Assignments</span>
                {(assignedCount > 0 || state.sequences.length > 0) && (
                  <Button variant="ghost" size="sm" className="h-6 text-[10px] px-2" onClick={handleResetAll}>
                    <RotateCcw className="h-3 w-3 mr-1" /> Reset All
                  </Button>
                )}
              </div>
              <AttackSequenceBuilder
                sequences={state.sequences}
                dice={state.dice}
                trayDiceIds={state.tray}
                selectedDieId={state.selectedDieId}
                disengaged={state.disengaged}
                noConsecutivePenalty={bonuses.noConsecutivePenalty}
                atkDieBonus={bonuses.atkDieBonus}
                onAddSequence={handleAddSequence}
                onRemoveSequence={handleRemoveSequence}
                onReorder={handleReorder}
                onAssignDie={handleAssignDieToSeq}
                onUnassignDie={handleUnassignDieFromSeq}
              />
              <DefenseBoard
                defense={state.defense}
                dice={state.dice}
                selectedDieId={state.selectedDieId}
                trayDiceIds={state.tray}
                onPlaceDie={handleDefensePlaceDie}
                onRemoveDie={handleDefenseRemoveDie}
                defDieBonus={bonuses.defDieBonus}
                flatDefensePoints={bonuses.flatDefensePoints}
                bonusDefenseAlloc={state.bonusDefenseAlloc}
                onBonusDefenseChange={handleBonusDefenseChange}
                autoDefendTorso={bonuses.autoDefendTorso}
                autoDefendRegions={state.autoDefendRegions}
                autoDefendSlots={bonuses.autoDefendSlots}
                onToggleAutoDefend={handleToggleAutoDefend}
                allRegionsDefended={bonuses.allRegionsDefended}
              />
            </div>
          </section>
          <CombatActionsPanel
            reactionsUsed={state.reactionsUsed}
            maxReactions={maxReactions}
            hasDefenseDice={hasDefenseDice}
            hasSequences={hasSequences}
            disengaged={state.disengaged}
            chargeUsed={chargeUsed}
            counterattackCost={bonuses.counterattackCost}
            onCounterattack={handleCounterattack}
            onCounterdefense={handleCounterdefense}
            onCharge={handleCharge}
            onBrace={handleBrace}
            onDisengage={handleDisengage}
          />
        </>
      )}
    </div>
  );
}
