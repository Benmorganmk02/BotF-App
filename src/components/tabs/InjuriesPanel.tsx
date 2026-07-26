import { useState } from 'react';
import { useChar } from '../../context/CharacterContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Trash2, Plus } from 'lucide-react';

export default function InjuriesPanel() {
  const { character: c, setCharacter } = useChar();
  const [extInput, setExtInput] = useState('');
  const [intInput, setIntInput] = useState('');

  const addInjury = (type: 'internal' | 'external', value: string) => {
    if (!value.trim()) return;
    setCharacter(p => ({ ...p, injuries: { ...p.injuries, [type]: [...p.injuries[type], value.trim()] } }));
    if (type === 'external') setExtInput(''); else setIntInput('');
  };
  const removeInjury = (type: 'internal' | 'external', i: number) =>
    setCharacter(p => ({ ...p, injuries: { ...p.injuries, [type]: p.injuries[type].filter((_, idx) => idx !== i) } }));

  const renderSection = (type: 'internal' | 'external', label: string, input: string, setInput: (v: string) => void) => (
    <div className="space-y-2">
      <h4 className="text-sm font-semibold text-foreground">{label}</h4>
      <div className="flex gap-2">
        <Input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && addInjury(type, input)}
          placeholder={`Add ${label.toLowerCase()}...`} className="flex-1" />
        <Button size="icon" onClick={() => addInjury(type, input)} disabled={!input.trim()}><Plus className="h-4 w-4" /></Button>
      </div>
      {c.injuries[type].length === 0 ? (
        <p className="text-xs text-muted-foreground italic">None</p>
      ) : (
        <div className="space-y-1.5">
          {c.injuries[type].map((inj, i) => (
            <div key={i} className="flex items-center justify-between px-3 py-1.5 rounded border border-border bg-card">
              <span className="text-sm text-foreground">{inj}</span>
              <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => removeInjury(type, i)}><Trash2 className="h-3 w-3" /></Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="p-4 space-y-6">
      {renderSection('external', 'External Injuries', extInput, setExtInput)}
      {renderSection('internal', 'Internal Injuries', intInput, setIntInput)}
    </div>
  );
}
