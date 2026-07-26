import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Zap } from 'lucide-react';
import { type Lightsaber, type LightsaberHiltType, LIGHTSABER_HILT_LABELS } from '../../types/character';
import { genId } from '../../utils/defaults';

const HILT_TYPES: LightsaberHiltType[] = ['single', 'shoto', 'double', 'pike'];

const HILT_DESCRIPTIONS: Record<LightsaberHiltType, string> = {
  single: 'Standard single-blade hilt',
  shoto: 'Shorter blade, offhand or quick use',
  double: 'Blade at each end of the hilt',
  pike: 'Long handle with extended reach',
};

interface Props {
  onSave: (s: Lightsaber) => void;
  onCancel?: () => void;
  initialSaber?: Lightsaber;
}

export default function LightsaberBuilder({ onSave, onCancel, initialSaber }: Props) {
  const [name, setName] = useState(initialSaber?.name ?? '');
  const [hiltType, setHiltType] = useState<LightsaberHiltType>(initialSaber?.hiltType ?? 'single');

  const handleSave = () => {
    if (!name.trim()) return;
    onSave({ id: initialSaber?.id ?? genId(), name: name.trim(), hiltType });
  };

  return (
    <div className="rounded-lg border border-primary/30 bg-card p-4 space-y-3">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Zap className="h-4 w-4 text-primary" />
        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          {initialSaber ? 'Edit Lightsaber' : 'New Lightsaber'}
        </span>
      </div>

      {/* Name */}
      <Input
        value={name}
        onChange={e => setName(e.target.value)}
        placeholder="Lightsaber name..."
        className="h-8"
      />

      {/* Hilt type picker */}
      <div>
        <p className="text-xs text-muted-foreground mb-2">Hilt Type</p>
        <div className="grid grid-cols-2 gap-2">
          {HILT_TYPES.map(type => (
            <button
              key={type}
              onClick={() => setHiltType(type)}
              className={[
                'rounded-md border px-3 py-2.5 text-left transition-colors',
                hiltType === type
                  ? 'border-primary bg-primary/10 text-foreground'
                  : 'border-border bg-background text-muted-foreground hover:border-primary/40 hover:text-foreground',
              ].join(' ')}
            >
              <div className="text-xs font-medium">{LIGHTSABER_HILT_LABELS[type]}</div>
              <div className="text-[10px] mt-0.5 opacity-70">{HILT_DESCRIPTIONS[type]}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Coming soon note */}
      <div className="rounded-md bg-muted/40 border border-border px-3 py-2 text-[11px] text-muted-foreground italic">
        Crystal, emitter, and energy cell customization coming soon.
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button size="sm" variant="outline" className="h-8 text-xs px-2.5" onClick={onCancel}>Cancel</Button>
        )}
        <Button size="sm" className="h-8 text-xs px-3 gap-1.5" onClick={handleSave} disabled={!name.trim()}>
          <Zap className="h-3 w-3" />
          {initialSaber ? 'Save Changes' : 'Create Lightsaber'}
        </Button>
      </div>
    </div>
  );
}
