import { useState } from 'react';
import { useChar } from '../../context/CharacterContext';
import { useDiceRoll } from '../../context/DiceRollContext';
import { SaberFormDef } from '../../utils/saberForms';
import { getSaberFormDice, getAvailProfPts, calcCostToLevel, effAttr } from '../../utils/mechanics';
import StatModifier from './StatModifier';
import RollButton from '../dice/RollButton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChevronUp, ChevronDown, Dices } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

// Per-level situational bonus tables
const FORM2_SINGLE_BONUS = [1, 4, 6]; // Makashi: +Xd6 vs single (index = effLvl-1)
const JUYO_SINGLE_BONUS  = [1, 2, 3]; // Juyo:    +Xd6 vs single
const SORESU_GUARANTEED  = [1, 2, 3]; // Soresu:  X auto-successes
const SORESU_ADV_DICE    = [2, 5, 10];// Soresu:  first X dice at 3+

function getForm1Bonus(effLvl: number, opponents: number): number {
  const extra = Math.max(0, opponents - 1);
  if (extra === 0) return 0;
  if (effLvl === 1) return 1;                       // flat +1d6 when >1 opp
  if (effLvl === 2) return Math.min(extra, 3) * 2;  // +2d6 each, max 3 extra
  if (effLvl === 3) return Math.min(extra, 4) * 3;  // +3d6 each, max 4 extra
  return 0;
}

interface SituationalProps {
  def: SaberFormDef;
  effLvl: number;
  dice: number;
}

function SituationalSection({ def, effLvl, dice }: SituationalProps) {
  const { roll, rollSoresuCombined } = useDiceRoll();
  const [oppStr, setOppStr] = useState('2');
  const [dsStr, setDsStr] = useState('25');

  if (effLvl < 1) return null;

  // Form I — Shii-Cho: multi-opponent
  if (def.key === 'form1') {
    const oppNum = Math.max(0, parseInt(oppStr) || 0);
    const bonus = getForm1Bonus(effLvl, oppNum);
    const total = dice + bonus;
    return (
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1">
          <span className="text-xs text-muted-foreground shrink-0">Opponents:</span>
          <Button size="icon" variant="outline" className="h-6 w-6 shrink-0"
            onClick={() => setOppStr(String(Math.max(0, oppNum - 1)))}
            disabled={oppNum <= 0}>
            <ChevronDown className="h-3 w-3" />
          </Button>
          <Input
            value={oppStr}
            onChange={e => setOppStr(e.target.value)}
            onBlur={() => setOppStr(String(Math.max(0, parseInt(oppStr) || 0)))}
            className="h-6 w-10 text-xs px-1 text-center"
          />
          <Button size="icon" variant="outline" className="h-6 w-6 shrink-0"
            onClick={() => setOppStr(String(oppNum + 1))}>
            <ChevronUp className="h-3 w-3" />
          </Button>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">{total}d6 <span className="text-primary">(+{bonus})</span></span>
          <RollButton label={`${def.name} vs ${oppNum} opponents`} diceCount={total}
            extras={{ note: `+${bonus}d6 multi-opp` }} size="sm" />
        </div>
      </div>
    );
  }

  // Form II — Makashi: duelist bonus
  if (def.key === 'form2') {
    const bonus = FORM2_SINGLE_BONUS[effLvl - 1];
    const total = dice + bonus;
    const autoAdv = effLvl === 3;
    return (
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-muted-foreground">
          {total}d6 <span className="text-primary">(+{bonus})</span>
          {autoAdv && <span className="ml-1 text-primary">· Auto-Adv</span>}
        </span>
        <Button size="sm" variant="outline" className="h-6 text-xs px-2 gap-1"
          onClick={() => roll(`${def.name} — Duelist`, total, autoAdv ? 'advantage' : 'normal',
            { note: `+${bonus}d6 vs single${autoAdv ? ' (Adv)' : ''}` })}>
          <Dices className="h-3 w-3" />vs Single Opponent
        </Button>
      </div>
    );
  }

  // Form III — Soresu: defensive roll with auto-successes + combined offense/defense roll
  if (def.key === 'form3') {
    const guaranteed = SORESU_GUARANTEED[effLvl - 1];
    const advDice = SORESU_ADV_DICE[effLvl - 1];
    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-muted-foreground">
            <span className="text-primary">+{guaranteed} auto</span> · <span className="text-primary">{advDice} adv dice</span>
          </span>
          <Button size="sm" variant="outline" className="h-6 text-xs px-2 gap-1"
            onClick={() => roll(`${def.name} — Defense`, dice, 'normal', {
              guaranteedSuccesses: guaranteed,
              advantageDiceCount: Math.min(advDice, dice),
              note: `Soresu Lv${effLvl}`,
            })}>
            <Dices className="h-3 w-3" />Defensive Roll
          </Button>
        </div>
        <Button size="sm" variant="outline" className="h-6 text-xs px-2 gap-1 border-primary/40 text-primary"
          onClick={() => rollSoresuCombined(`${def.name} — Offense + Defense`, dice, Math.min(advDice, dice))}>
          <Dices className="h-3 w-3" />Offense + Defense
        </Button>
      </div>
    );
  }

  // Form VII — Juyo: single opponent fury bonus
  if (def.key === 'form7') {
    const bonus = JUYO_SINGLE_BONUS[effLvl - 1];
    const total = dice + bonus;
    return (
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-muted-foreground">{total}d6 <span className="text-primary">(+{bonus})</span></span>
        <RollButton label={`${def.name} — Fury`} diceCount={total}
          extras={{ note: `+${bonus}d6 vs single` }} size="sm" />
      </div>
    );
  }

  // Form VIII — Vaapad: dark side scaling
  if (def.key === 'form8') {
    const dsNum = Math.max(0, parseInt(dsStr) || 0);
    const bonus = Math.floor(dsNum / 25);
    const total = dice + bonus;
    return (
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1">
          <span className="text-xs text-muted-foreground shrink-0">Target DS:</span>
          <Button size="icon" variant="outline" className="h-6 w-6 shrink-0"
            onClick={() => setDsStr(String(Math.max(0, dsNum - 25)))}
            disabled={dsNum <= 0}>
            <ChevronDown className="h-3 w-3" />
          </Button>
          <Input
            value={dsStr}
            onChange={e => setDsStr(e.target.value)}
            onBlur={() => setDsStr(String(Math.max(0, parseInt(dsStr) || 0)))}
            className="h-6 w-12 text-xs px-1 text-center"
          />
          <Button size="icon" variant="outline" className="h-6 w-6 shrink-0"
            onClick={() => setDsStr(String(dsNum + 25))}>
            <ChevronUp className="h-3 w-3" />
          </Button>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">{total}d6 <span className="text-primary">(+{bonus})</span></span>
          <RollButton label={`${def.name} vs ${dsNum} DS`} diceCount={total}
            extras={{ note: `+${bonus}d6 (${dsNum} DS)` }} size="sm" />
        </div>
      </div>
    );
  }

  return null;
}

interface Props { def: SaberFormDef; }

const SITUATIONAL_FORMS = new Set(['form1', 'form2', 'form3', 'form7', 'form8']);

export default function SaberFormCard({ def }: Props) {
  const { character: c, setCharacter } = useChar();
  const form = c.saberForms[def.key] ?? { level: 0, physicalStat: def.physicalDefault, mentalStat: def.mentalDefault, itemBonus: 0, modifier: 0 };
  const isGM = c.characterType === 'gm';
  const avail = getAvailProfPts(c);
  const nextCost = calcCostToLevel(form.level + 1) - calcCostToLevel(form.level);
  const canInc = form.level < 3 && (isGM || avail >= nextCost);
  const onenesBonus = c.forceOneness && form.level > 0 ? 1 : 0;
  const effLvl = Math.min(3, Math.max(0, form.level + form.modifier + onenesBonus));
  const dice = getSaberFormDice(c, def.key);

  const phys = effAttr(c, form.physicalStat);
  const physDice = def.doublesPhysical ? phys * 2 : phys;
  const mentalDice = effAttr(c, form.mentalStat);
  const baseDice = effLvl > 0 ? (def.levels[effLvl - 1]?.baseDice ?? 0) : 0;
  const physLabel = form.physicalStat.toUpperCase();
  const mentalLabel = form.mentalStat.toUpperCase();
  const physStr = def.doublesPhysical ? `${physLabel}(${phys}×2=${physDice})` : `${physLabel}(${phys})`;
  const calcStr = form.level > 0
    ? `3 + ${physStr} + ${mentalLabel}(${mentalDice}) + Base(${baseDice}) + Item(${form.itemBonus}) = ${dice}d6`
    : 'Not trained (level 0)';

  const update = (patch: object) =>
    setCharacter(p => ({ ...p, saberForms: { ...p.saberForms, [def.key]: { ...form, ...patch } } }));

  const showSituational = form.level > 0 && effLvl > 0 && SITUATIONAL_FORMS.has(def.key);

  return (
    <div className="rounded-lg border border-border bg-card p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-foreground">{def.name}</span>
        {effLvl !== form.level && <Badge variant="secondary" className="text-xs">Eff. {effLvl}</Badge>}
      </div>
      {def.drawback && <p className="text-xs text-destructive/80 italic">{def.drawback}</p>}

      <div className="flex items-center gap-3">
        <div className="flex items-center gap-1">
          <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => update({ level: form.level + 1 })} disabled={!canInc}><ChevronUp className="h-3 w-3" /></Button>
          <span className="text-xl font-bold text-foreground min-w-[1.5rem] text-center">{form.level}/3</span>
          <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => update({ level: Math.max(0, form.level - 1) })} disabled={form.level === 0}><ChevronDown className="h-3 w-3" /></Button>
        </div>
        <div className="flex items-center gap-1 ml-auto">
          <span className="text-sm font-semibold text-foreground">{form.level > 0 ? `${dice}d6` : '—'}</span>
          <RollButton label={def.name} diceCount={dice} size="sm" />
        </div>
        <Input type="number" value={form.itemBonus} onChange={e => update({ itemBonus: +e.target.value })}
          className="h-6 w-14 text-xs px-1" placeholder="Item+" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <p className="text-xs text-muted-foreground mb-1">Physical</p>
          <Select value={form.physicalStat} onValueChange={v => update({ physicalStat: v })} disabled={!!def.physicalLocked}>
            <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="str">STR</SelectItem><SelectItem value="dex">DEX</SelectItem></SelectContent>
          </Select>
        </div>
        <div>
          <p className="text-xs text-muted-foreground mb-1">Mental</p>
          <Select value={form.mentalStat} onValueChange={v => update({ mentalStat: v })} disabled={!!def.mentalLocked}>
            <SelectTrigger className="h-7 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="wis">WIS</SelectItem><SelectItem value="int">INT</SelectItem></SelectContent>
          </Select>
        </div>
      </div>

      <div className="text-xs text-muted-foreground bg-muted/30 rounded px-2 py-1.5 font-mono leading-relaxed">
        {calcStr}
      </div>

      {form.level > 0 && effLvl > 0 && (
        <p className="text-xs text-muted-foreground italic">{def.levels[effLvl - 1]?.description}</p>
      )}

      {/* Situational rolls section */}
      {showSituational && (
        <div className="border-t border-border pt-2 space-y-1.5">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Situational</p>
          <SituationalSection def={def} effLvl={effLvl} dice={dice} />
        </div>
      )}

      <StatModifier value={form.modifier} onChange={v => update({ modifier: v })} label="Modifier"
        extra={onenesBonus > 0 ? '(+1 Oneness)' : undefined} />
    </div>
  );
}
