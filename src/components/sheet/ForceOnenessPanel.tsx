import { useChar } from '../../context/CharacterContext';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Zap } from 'lucide-react';

export default function ForceOnenessPanel() {
  const { character: c, setCharacter } = useChar();
  const isActive = c.forceOneness;

  const handleToggle = () => {
    if (!isActive) {
      if (c.destinyPoints < 3) { toast.error('Force Oneness requires 3 Destiny Points to activate.'); return; }
      setCharacter(p => ({ ...p, forceOneness: true, destinyPoints: p.destinyPoints - 3 }));
    } else {
      setCharacter(p => ({ ...p, forceOneness: false }));
    }
  };

  return (
    <div className="rounded-lg border border-border bg-card p-3 space-y-2">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
            <Zap className="h-4 w-4 text-yellow-400" /> Force Oneness
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">Costs 3 Destiny Points to activate</p>
        </div>
        <Button variant={isActive ? 'default' : 'outline'} size="sm"
          className={isActive ? 'bg-yellow-500 hover:bg-yellow-600 text-black font-bold' : ''}
          onClick={handleToggle}>
          {isActive ? '★ ACTIVE' : 'Activate (3 DP)'}
        </Button>
      </div>
      {isActive && (
        <div className="text-xs text-yellow-400/80 space-y-0.5 border-t border-border pt-2">
          <p>• +1 to all Force schools (Body, Alter, Mind, Sense)</p>
          <p>• +1 to all known saber forms (base level &gt; 0)</p>
          <p>• Regain full FP after each Force action</p>
        </div>
      )}
    </div>
  );
}
