import { useState } from 'react';
import { useChar } from '../../context/CharacterContext';
import { useDiceRoll } from '../../context/DiceRollContext';
import type { Weapon, Lightsaber, Bow, Crossbow } from '../../types/character';
import { LIGHTSABER_HILT_LABELS } from '../../types/character';
import WeaponBuilder from './WeaponBuilder';
import LightsaberBuilder from './LightsaberBuilder';
import BowBuilder from './BowBuilder';
import CrossbowBuilder from './CrossbowBuilder';
import BowCard from './BowCard';
import CrossbowCard from './CrossbowCard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, Edit2, Plus, Link, Unlink, Zap, ChevronUp, ChevronDown, Dices, ArrowUp, ArrowDown } from 'lucide-react';
import {
  getTotalMultiplierForHandedness, getMultiplierDisplay, getDamageDie,
  getWeaponModDisplay, getWeaponModifier,
  handednessLabel, getHandleTypeLabel, getHandleSizes, HEAD_CATEGORIES, parseDieSides,
} from '../../utils/weaponData';
import { getProfDice, getSaberFormDice, effAttr } from '../../utils/mechanics';
import { SABER_FORMS, SaberFormDef } from '../../utils/saberForms';
import RollButton from '../dice/RollButton';
import DamageRollButton from '../dice/DamageRollButton';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

// ── Situational bonus tables (mirrors SaberFormCard) ─────────────────────────
const FORM2_SINGLE_BONUS = [1, 4, 6];
const JUYO_SINGLE_BONUS  = [1, 2, 3];
const SORESU_GUARANTEED  = [1, 2, 3];
const SORESU_ADV_DICE    = [2, 5, 10];
const SITUATIONAL_FORMS  = new Set(['form1', 'form2', 'form3', 'form7', 'form8']);

function getForm1Bonus(effLvl: number, opponents: number): number {
  const extra = Math.max(0, opponents - 1);
  if (extra === 0) return 0;
  if (effLvl === 1) return 1;
  if (effLvl === 2) return Math.min(extra, 3) * 2;
  if (effLvl === 3) return Math.min(extra, 4) * 3;
  return 0;
}

// ── Compact situational rolls embedded in the lightsaber card ─────────────────
function LightsaberSituational({ def, effLvl, dice, saberName }: {
  def: SaberFormDef;
  effLvl: number;
  dice: number;
  saberName: string;
}) {
  const { roll, rollSoresuCombined } = useDiceRoll();
  const [oppStr, setOppStr] = useState('2');
  const [dsStr, setDsStr] = useState('25');

  if (effLvl < 1) return null;

  const label = (suffix: string) => `${saberName} — ${def.name} ${suffix}`;

  // Form I — Shii-Cho
  if (def.key === 'form1') {
    const oppNum = Math.max(0, parseInt(oppStr) || 0);
    const bonus = getForm1Bonus(effLvl, oppNum);
    const total = dice + bonus;
    return (
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1">
          <span className="text-xs text-muted-foreground shrink-0">Opponents:</span>
          <Button size="icon" variant="outline" className="h-6 w-6 shrink-0"
            onClick={() => setOppStr(String(Math.max(0, oppNum - 1)))} disabled={oppNum <= 0}>
            <ChevronDown className="h-3 w-3" />
          </Button>
          <Input value={oppStr} onChange={e => setOppStr(e.target.value)}
            onBlur={() => setOppStr(String(Math.max(0, parseInt(oppStr) || 0)))}
            className="h-6 w-10 text-xs px-1 text-center" />
          <Button size="icon" variant="outline" className="h-6 w-6 shrink-0"
            onClick={() => setOppStr(String(oppNum + 1))}>
            <ChevronUp className="h-3 w-3" />
          </Button>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">
            {total}d6 <span className="text-primary">(+{bonus})</span>
          </span>
          <RollButton label={label(`vs ${oppNum} opponents`)} diceCount={total}
            extras={{ note: `+${bonus}d6 multi-opp` }} size="sm" />
        </div>
      </div>
    );
  }

  // Form II — Makashi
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
          onClick={() => roll(label('— Duelist'), total, autoAdv ? 'advantage' : 'normal',
            { note: `+${bonus}d6 vs single${autoAdv ? ' (Adv)' : ''}` })}>
          <Dices className="h-3 w-3" />vs Single Opponent
        </Button>
      </div>
    );
  }

  // Form III — Soresu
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
            onClick={() => roll(label('— Defense'), dice, 'normal', {
              guaranteedSuccesses: guaranteed,
              advantageDiceCount: Math.min(advDice, dice),
              note: `Soresu Lv${effLvl}`,
            })}>
            <Dices className="h-3 w-3" />Defensive Roll
          </Button>
        </div>
        <Button size="sm" variant="outline" className="h-6 text-xs px-2 gap-1 border-primary/40 text-primary"
          onClick={() => rollSoresuCombined(label('— Offense + Defense'), dice, Math.min(advDice, dice))}>
          <Dices className="h-3 w-3" />Offense + Defense
        </Button>
      </div>
    );
  }

  // Form VII — Juyo
  if (def.key === 'form7') {
    const bonus = JUYO_SINGLE_BONUS[effLvl - 1];
    const total = dice + bonus;
    return (
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-muted-foreground">
          {total}d6 <span className="text-primary">(+{bonus})</span>
        </span>
        <RollButton label={label('— Fury')} diceCount={total}
          extras={{ note: `+${bonus}d6 vs single` }} size="sm" />
      </div>
    );
  }

  // Form VIII — Vaapad
  if (def.key === 'form8') {
    const dsNum = Math.max(0, parseInt(dsStr) || 0);
    const bonus = Math.floor(dsNum / 25);
    const total = dice + bonus;
    return (
      <div className="flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1">
          <span className="text-xs text-muted-foreground shrink-0">Target DS:</span>
          <Button size="icon" variant="outline" className="h-6 w-6 shrink-0"
            onClick={() => setDsStr(String(Math.max(0, dsNum - 25)))} disabled={dsNum <= 0}>
            <ChevronDown className="h-3 w-3" />
          </Button>
          <Input value={dsStr} onChange={e => setDsStr(e.target.value)}
            onBlur={() => setDsStr(String(Math.max(0, parseInt(dsStr) || 0)))}
            className="h-6 w-12 text-xs px-1 text-center" />
          <Button size="icon" variant="outline" className="h-6 w-6 shrink-0"
            onClick={() => setDsStr(String(dsNum + 25))}>
            <ChevronUp className="h-3 w-3" />
          </Button>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">
            {total}d6 <span className="text-primary">(+{bonus})</span>
          </span>
          <RollButton label={label(`vs ${dsNum} DS`)} diceCount={total}
            extras={{ note: `+${bonus}d6 (${dsNum} DS)` }} size="sm" />
        </div>
      </div>
    );
  }

  return null;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function weaponSummaryLine(w: Weapon): string {
  const ht = getHandleTypeLabel(w.handleType);
  const sizes = getHandleSizes(w.handleType as Parameters<typeof getHandleSizes>[0]);
  const sizeLabel = sizes.find(s => s.id === w.handleSize)?.label ?? w.handleSize;
  const sizeRange = sizes.find(s => s.id === w.handleSize)?.range ?? '';
  const headParts = w.heads.map(h => {
    const catLabel = HEAD_CATEGORIES.find(c => c.id === h.category)?.label ?? h.category;
    const subLabel = HEAD_CATEGORIES.find(c => c.id === h.category)?.subTypes.find(s => s.id === h.subType)?.label ?? h.subType;
    return `${catLabel} (${subLabel})`;
  }).join(' + ');
  return `${ht} Handle — ${sizeLabel} (${sizeRange})${headParts ? ` · ${headParts}` : ''}`;
}

// ── Weapon Card ───────────────────────────────────────────────────────────────
function WeaponCard({ weapon, onEdit, onDelete, onMoveUp, onMoveDown }: {
  weapon: Weapon;
  onEdit: () => void;
  onDelete: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}) {
  const { character: c, setCharacter } = useChar();
  const weaponProfs = c.proficiencies.filter(p => p.profType === 'weapon' && !p.isForceSchool);
  const linkedProf = weapon.linkedProficiencyId ? c.proficiencies.find(p => p.id === weapon.linkedProficiencyId) : undefined;
  const profDice = linkedProf ? getProfDice(c, linkedProf) : 0;
  const grip = weapon.handedness === '1h2h' ? (weapon.currentGrip ?? '1h') : weapon.handedness;
  const weaponMod = weapon.attackModOverride != null
    ? weapon.attackModOverride
    : getWeaponModifier(weapon.classification, grip, weapon.weight);
  const totalAttackDice = profDice + weaponMod;
  const validHeads = weapon.heads.filter(h => h.category && h.subType);

  const toggleGrip = (g: '1h' | '2h') => {
    setCharacter(p => ({
      ...p,
      weapons: p.weapons.map(w => w.id === weapon.id ? { ...w, currentGrip: g } : w),
    }));
  };

  const linkProf = (profId: string) => {
    const newId = profId === '__none__' ? undefined : profId;
    setCharacter(p => ({
      ...p,
      weapons: p.weapons.map(w => w.id === weapon.id ? { ...w, linkedProficiencyId: newId } : w),
    }));
  };

  return (
    <div className="rounded-lg border border-border bg-card p-3 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-medium text-sm text-foreground">{weapon.name}</span>
            <Badge variant={weapon.classification === 'martial' ? 'default' : 'outline'} className="text-xs">
              {weapon.classification === 'martial' ? 'Martial' : 'Simple'}
            </Badge>
            <Badge variant="secondary" className="text-xs">{handednessLabel(weapon.handedness)}</Badge>
            {weapon.weight === 'heavy' && <Badge variant="destructive" className="text-xs">Heavy</Badge>}
            {weapon.handedness === '1h2h' && (
              <div className="inline-flex rounded-md border border-border overflow-hidden ml-1">
                <button onClick={() => toggleGrip('1h')} className={`px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${grip === '1h' ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground hover:bg-muted'}`}>1H</button>
                <button onClick={() => toggleGrip('2h')} className={`px-1.5 py-0.5 text-[10px] font-semibold transition-colors ${grip === '2h' ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground hover:bg-muted'}`}>2H</button>
              </div>
            )}
          </div>
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{weaponSummaryLine(weapon)}</p>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          {(onMoveUp !== undefined || onMoveDown !== undefined) && (
            <>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onMoveUp} disabled={!onMoveUp}><ArrowUp className="h-3 w-3" /></Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onMoveDown} disabled={!onMoveDown}><ArrowDown className="h-3 w-3" /></Button>
            </>
          )}
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onEdit}><Edit2 className="h-3 w-3" /></Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive"><Trash2 className="h-3 w-3" /></Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {weapon.name}?</AlertDialogTitle>
                <AlertDialogDescription>This will permanently remove the weapon from your character.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={onDelete}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      <div className="rounded bg-muted/30 border border-border/50 px-2.5 py-2 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs">
            <span className="text-muted-foreground">Weapon Mod: </span>
            <span className="font-semibold text-foreground">+{weaponMod}d6</span>
            {linkedProf && (
              <span className="text-muted-foreground ml-1.5">
                → Atk: <span className="font-bold text-foreground">{totalAttackDice}d6</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {linkedProf ? (
              <RollButton label={`${weapon.name} Attack (${linkedProf.name})`} diceCount={totalAttackDice} size="sm" />
            ) : (
              <span className="text-[10px] text-muted-foreground italic">Link prof for attack</span>
            )}
          </div>
        </div>

        {validHeads.map((h, i) => {
          const mult = getTotalMultiplierForHandedness(h.category, h.subType, grip);
          const multDisplay = getMultiplierDisplay(h.category, h.subType, grip);
          const die = getDamageDie(h.category, h.subType);
          const catLabel = HEAD_CATEGORIES.find(cat => cat.id === h.category)?.label ?? h.category;
          const subLabel = HEAD_CATEGORIES.find(cat => cat.id === h.category)?.subTypes.find(s => s.id === h.subType)?.label ?? h.subType;
          return (
            <div key={i} className="flex items-center justify-between gap-2">
              <div className="text-xs">
                <span className="text-muted-foreground">Dmg{validHeads.length > 1 ? ` H${i + 1}` : ''}: </span>
                <span className="font-semibold text-foreground">{die} × {multDisplay}</span>
                <span className="text-muted-foreground text-[10px] ml-1">({catLabel} — {subLabel})</span>
              </div>
              <DamageRollButton
                label={`${weapon.name} — ${catLabel} (${subLabel})`}
                multiplier={mult}
                dieSides={parseDieSides(die)}
                size="sm"
              />
            </div>
          );
        })}
        {validHeads.length === 0 && (
          <p className="text-[11px] text-muted-foreground italic">No heads configured — edit to add damage.</p>
        )}
      </div>

      <div className="flex items-center gap-2">
        {linkedProf ? <Link className="h-3 w-3 text-primary shrink-0" /> : <Unlink className="h-3 w-3 text-muted-foreground shrink-0" />}
        <span className="text-xs text-muted-foreground shrink-0">Proficiency:</span>
        <Select value={weapon.linkedProficiencyId ?? '__none__'} onValueChange={linkProf}>
          <SelectTrigger className="h-7 text-xs flex-1">
            <SelectValue placeholder="Unlinked" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">Unlinked</SelectItem>
            {weaponProfs.map(p => (
              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

// ── Lightsaber Card ───────────────────────────────────────────────────────────
function LightsaberCard({ saber, onEdit, onDelete, onMoveUp, onMoveDown }: {
  saber: Lightsaber;
  onEdit: () => void;
  onDelete: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
}) {
  const { character: c, setCharacter } = useChar();

  const trainedForms = SABER_FORMS.filter(f => {
    const form = c.saberForms[f.key];
    return form && form.level >= 1;
  });

  const linkedFormDef = saber.linkedFormKey ? SABER_FORMS.find(f => f.key === saber.linkedFormKey) : undefined;
  const formDice = saber.linkedFormKey ? getSaberFormDice(c, saber.linkedFormKey) : 0;

  // Compute effective level and calc note for the linked form
  let calcNote = '';
  let effLvl = 0;
  if (linkedFormDef) {
    const form = c.saberForms[linkedFormDef.key];
    if (form) {
      const onenesBonus = c.forceOneness && form.level > 0 ? 1 : 0;
      effLvl = Math.min(3, Math.max(0, form.level + form.modifier + onenesBonus));
      const baseDice = effLvl > 0 ? (linkedFormDef.levels[effLvl - 1]?.baseDice ?? 0) : 0;
      const phys = effAttr(c, form.physicalStat);
      const physDice = linkedFormDef.doublesPhysical ? phys * 2 : phys;
      const mentalDice = effAttr(c, form.mentalStat);
      const physLabel = form.physicalStat.toUpperCase();
      const mentalLabel = form.mentalStat.toUpperCase();
      calcNote = `3+${physLabel}(${physDice})+${mentalLabel}(${mentalDice})+Base(${baseDice})+Item(${form.itemBonus})`;
    }
  }

  const showSituational = !!linkedFormDef && effLvl > 0 && SITUATIONAL_FORMS.has(linkedFormDef.key);

  const setLinkedForm = (formKey: string) => {
    const newKey = formKey === '__none__' ? undefined : formKey;
    setCharacter(p => ({
      ...p,
      lightsabers: (p.lightsabers ?? []).map(s =>
        s.id === saber.id ? { ...s, linkedFormKey: newKey } : s
      ),
    }));
  };

  return (
    <div className="rounded-lg border border-primary/30 bg-card p-3 space-y-2">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Zap className="h-4 w-4 text-primary shrink-0" />
          <div className="min-w-0">
            <span className="font-medium text-sm text-foreground">{saber.name}</span>
            <p className="text-xs text-muted-foreground">{LIGHTSABER_HILT_LABELS[saber.hiltType]}</p>
          </div>
        </div>
        <div className="flex items-center gap-0.5 shrink-0">
          {(onMoveUp !== undefined || onMoveDown !== undefined) && (
            <>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onMoveUp} disabled={!onMoveUp}><ArrowUp className="h-3 w-3" /></Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onMoveDown} disabled={!onMoveDown}><ArrowDown className="h-3 w-3" /></Button>
            </>
          )}
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onEdit}><Edit2 className="h-3 w-3" /></Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive"><Trash2 className="h-3 w-3" /></Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {saber.name}?</AlertDialogTitle>
                <AlertDialogDescription>This will permanently remove the lightsaber from your character.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={onDelete}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Stats area */}
      <div className="rounded bg-muted/30 border border-border/50 px-2.5 py-2 space-y-1.5">
        {/* Form picker */}
        <div className="flex items-center gap-2">
          {linkedFormDef
            ? <Link className="h-3 w-3 text-primary shrink-0" />
            : <Unlink className="h-3 w-3 text-muted-foreground shrink-0" />}
          <span className="text-xs text-muted-foreground shrink-0">Form:</span>
          <Select value={saber.linkedFormKey ?? '__none__'} onValueChange={setLinkedForm}>
            <SelectTrigger className="h-7 text-xs flex-1">
              <SelectValue placeholder="Unlinked" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">Unlinked</SelectItem>
              {trainedForms.map(f => (
                <SelectItem key={f.key} value={f.key}>{f.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Base attack row */}
        {linkedFormDef ? (
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs">
              <span className="text-muted-foreground">Attack: </span>
              <span className="font-bold text-foreground">{formDice}d6</span>
              {calcNote && <span className="text-muted-foreground text-[10px] ml-1">{calcNote}</span>}
            </div>
            <RollButton label={`${saber.name} — ${linkedFormDef.name}`} diceCount={formDice} size="sm" />
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground italic">
            {trainedForms.length === 0 ? 'Train a saber form to enable attack rolls.' : 'Link a form to enable attack rolls.'}
          </p>
        )}

        {/* Situational section — only for forms that have bonus rolls */}
        {showSituational && linkedFormDef && (
          <div className="border-t border-border pt-1.5 space-y-1">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">Situational</p>
            <LightsaberSituational
              def={linkedFormDef}
              effLvl={effLvl}
              dice={formDice}
              saberName={saber.name}
            />
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Panel ────────────────────────────────────────────────────────────────
type BuilderMode = 'weapon' | 'lightsaber' | 'bow' | 'crossbow' | null;

export default function WeaponsPanel() {
  const { character: c, setCharacter } = useChar();
  const weapons = c.weapons ?? [];
  const lightsabers = c.lightsabers ?? [];
  const bows = c.bows ?? [];
  const crossbows = c.crossbows ?? [];
  const isStarWars = c.characterType === 'starwars';
  const [builderMode, setBuilderMode] = useState<BuilderMode>(null);
  const [editingWeapon, setEditingWeapon] = useState<Weapon | undefined>(undefined);
  const [editingSaber, setEditingSaber] = useState<Lightsaber | undefined>(undefined);
  const [editingBow, setEditingBow] = useState<Bow | undefined>(undefined);
  const [editingCrossbow, setEditingCrossbow] = useState<Crossbow | undefined>(undefined);

  const saveWeapon = (w: Weapon) => {
    setCharacter(p => { const ws = p.weapons ?? []; const idx = ws.findIndex(x => x.id === w.id); return { ...p, weapons: idx >= 0 ? ws.map((x, i) => i === idx ? w : x) : [...ws, w] }; });
    setBuilderMode(null); setEditingWeapon(undefined);
  };
  const saveLightsaber = (s: Lightsaber) => {
    setCharacter(p => { const ls = p.lightsabers ?? []; const idx = ls.findIndex(x => x.id === s.id); return { ...p, lightsabers: idx >= 0 ? ls.map((x, i) => i === idx ? s : x) : [...ls, s] }; });
    setBuilderMode(null); setEditingSaber(undefined);
  };
  const saveBow = (b: Bow) => {
    setCharacter(p => { const bs = p.bows ?? []; const idx = bs.findIndex(x => x.id === b.id); return { ...p, bows: idx >= 0 ? bs.map((x, i) => i === idx ? b : x) : [...bs, b] }; });
    setBuilderMode(null); setEditingBow(undefined);
  };
  const saveCrossbow = (x: Crossbow) => {
    setCharacter(p => { const xs = p.crossbows ?? []; const idx = xs.findIndex(c => c.id === x.id); return { ...p, crossbows: idx >= 0 ? xs.map((c, i) => i === idx ? x : c) : [...xs, x] }; });
    setBuilderMode(null); setEditingCrossbow(undefined);
  };

  const deleteWeapon = (id: string) => setCharacter(p => ({ ...p, weapons: (p.weapons ?? []).filter(w => w.id !== id) }));
  const deleteLightsaber = (id: string) => setCharacter(p => ({ ...p, lightsabers: (p.lightsabers ?? []).filter(s => s.id !== id) }));
  const deleteBow = (id: string) => setCharacter(p => ({ ...p, bows: (p.bows ?? []).filter(b => b.id !== id) }));
  const deleteCrossbow = (id: string) => setCharacter(p => ({ ...p, crossbows: (p.crossbows ?? []).filter(x => x.id !== id) }));

  const swapAt = <T,>(arr: T[], i: number, j: number): T[] => {
    const next = [...arr]; [next[i], next[j]] = [next[j], next[i]]; return next;
  };
  const moveWeapon = (idx: number, dir: -1 | 1) => {
    const t = idx + dir; if (t < 0 || t >= weapons.length) return;
    setCharacter(p => ({ ...p, weapons: swapAt(p.weapons ?? [], idx, t) }));
  };
  const moveBow = (idx: number, dir: -1 | 1) => {
    const t = idx + dir; if (t < 0 || t >= bows.length) return;
    setCharacter(p => ({ ...p, bows: swapAt(p.bows ?? [], idx, t) }));
  };
  const moveCrossbow = (idx: number, dir: -1 | 1) => {
    const t = idx + dir; if (t < 0 || t >= crossbows.length) return;
    setCharacter(p => ({ ...p, crossbows: swapAt(p.crossbows ?? [], idx, t) }));
  };
  const moveLightsaber = (idx: number, dir: -1 | 1) => {
    const t = idx + dir; if (t < 0 || t >= lightsabers.length) return;
    setCharacter(p => ({ ...p, lightsabers: swapAt(p.lightsabers ?? [], idx, t) }));
  };

  const cancelBuilder = () => { setBuilderMode(null); setEditingWeapon(undefined); setEditingSaber(undefined); setEditingBow(undefined); setEditingCrossbow(undefined); };

  const hasNothing = weapons.length === 0 && bows.length === 0 && crossbows.length === 0 && (!isStarWars || lightsabers.length === 0);

  return (
    <div className="p-4 space-y-4">
      {builderMode === 'weapon' && <WeaponBuilder onSave={saveWeapon} onCancel={cancelBuilder} initialWeapon={editingWeapon} />}
      {isStarWars && builderMode === 'lightsaber' && <LightsaberBuilder onSave={saveLightsaber} onCancel={cancelBuilder} initialSaber={editingSaber} />}
      {builderMode === 'bow' && <BowBuilder onSave={saveBow} onCancel={cancelBuilder} initialBow={editingBow} />}
      {builderMode === 'crossbow' && <CrossbowBuilder onSave={saveCrossbow} onCancel={cancelBuilder} initialCrossbow={editingCrossbow} />}

      {!builderMode && (
        <div className="flex gap-2 flex-wrap">
          <Button size="sm" variant="outline" className="gap-1.5 h-9 flex-1 min-w-[120px]" onClick={() => setBuilderMode('weapon')}>
            <Plus className="h-4 w-4" /> Add Weapon
          </Button>
          <Button size="sm" variant="outline" className="gap-1.5 h-9 flex-1 min-w-[100px]" onClick={() => setBuilderMode('bow')}>
            <Plus className="h-4 w-4" /> Add Bow
          </Button>
          <Button size="sm" variant="outline" className="gap-1.5 h-9 flex-1 min-w-[120px]" onClick={() => setBuilderMode('crossbow')}>
            <Plus className="h-4 w-4" /> Add Crossbow
          </Button>
          {isStarWars && (
            <Button size="sm" variant="outline" className="gap-1.5 h-9 flex-1 min-w-[120px] border-primary/40 text-primary" onClick={() => setBuilderMode('lightsaber')}>
              <Zap className="h-4 w-4" /> Add Lightsaber
            </Button>
          )}
        </div>
      )}

      {!builderMode && weapons.length > 0 && (
        <div className="space-y-3">
          {weapons.map((w, idx) => (
            <WeaponCard key={w.id} weapon={w}
              onEdit={() => { setEditingWeapon(w); setBuilderMode('weapon'); }}
              onDelete={() => deleteWeapon(w.id)}
              onMoveUp={idx > 0 ? () => moveWeapon(idx, -1) : undefined}
              onMoveDown={idx < weapons.length - 1 ? () => moveWeapon(idx, 1) : undefined}
            />
          ))}
        </div>
      )}

      {!builderMode && bows.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Bows</span>
            <div className="flex-1 h-px bg-border" />
          </div>
          {bows.map((b, idx) => (
            <BowCard key={b.id} bow={b}
              onEdit={() => { setEditingBow(b); setBuilderMode('bow'); }}
              onDelete={() => deleteBow(b.id)}
              onMoveUp={idx > 0 ? () => moveBow(idx, -1) : undefined}
              onMoveDown={idx < bows.length - 1 ? () => moveBow(idx, 1) : undefined}
            />
          ))}
        </div>
      )}

      {!builderMode && crossbows.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Crossbows</span>
            <div className="flex-1 h-px bg-border" />
          </div>
          {crossbows.map((x, idx) => (
            <CrossbowCard key={x.id} crossbow={x}
              onEdit={() => { setEditingCrossbow(x); setBuilderMode('crossbow'); }}
              onDelete={() => deleteCrossbow(x.id)}
              onMoveUp={idx > 0 ? () => moveCrossbow(idx, -1) : undefined}
              onMoveDown={idx < crossbows.length - 1 ? () => moveCrossbow(idx, 1) : undefined}
            />
          ))}
        </div>
      )}

      {isStarWars && !builderMode && lightsabers.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Zap className="h-3.5 w-3.5 text-primary" />
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Lightsabers</span>
            <div className="flex-1 h-px bg-border" />
          </div>
          {lightsabers.map((s, idx) => (
            <LightsaberCard key={s.id} saber={s}
              onEdit={() => { setEditingSaber(s); setBuilderMode('lightsaber'); }}
              onDelete={() => deleteLightsaber(s.id)}
              onMoveUp={idx > 0 ? () => moveLightsaber(idx, -1) : undefined}
              onMoveDown={idx < lightsabers.length - 1 ? () => moveLightsaber(idx, 1) : undefined}
            />
          ))}
        </div>
      )}

      {!builderMode && hasNothing && (
        <p className="text-sm text-muted-foreground italic text-center py-6">No weapons yet. Build one above.</p>
      )}
    </div>
  );
}
