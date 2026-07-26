import { SABER_FORMS } from '../../utils/saberForms';
import SaberFormCard from '../sheet/SaberFormCard';
import { Swords } from 'lucide-react';

export default function SaberFormsSection() {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Swords className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-bold text-foreground">Lightsaber Combat Forms</h3>
        <div className="flex-1 h-px bg-border" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {SABER_FORMS.map(def => <SaberFormCard key={def.key} def={def} />)}
      </div>
    </div>
  );
}
