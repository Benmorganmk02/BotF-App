import { useChar } from '../../context/CharacterContext';
import { ARMOR_LAYERS, ARMOR_SLOTS, ARMOR_LAYER_LABELS, ARMOR_SLOT_LABELS, ArmorLayer, ArmorSlot } from '../../types/character';
import { Input } from '@/components/ui/input';

export default function ArmorPanel() {
  const { character: c, setCharacter } = useChar();
  const update = (layer: ArmorLayer, slot: ArmorSlot, v: string) =>
    setCharacter(p => ({ ...p, armor: { ...p.armor, [layer]: { ...p.armor[layer], [slot]: v } } }));

  return (
    <div className="p-4 space-y-4 overflow-x-auto">
      <table className="w-full text-sm border-collapse">
        <thead>
          <tr>
            <th className="text-left text-xs text-muted-foreground py-1 pr-3 font-medium w-28">Layer</th>
            {ARMOR_SLOTS.map(s => (
              <th key={s} className="text-xs text-muted-foreground py-1 px-1 font-medium text-center min-w-[90px]">{ARMOR_SLOT_LABELS[s]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ARMOR_LAYERS.map(layer => (
            <tr key={layer} className="border-t border-border">
              <td className="text-xs font-medium text-foreground py-2 pr-3">{ARMOR_LAYER_LABELS[layer]}</td>
              {ARMOR_SLOTS.map(slot => (
                <td key={slot} className="py-1.5 px-1">
                  <Input value={c.armor[layer][slot]} onChange={e => update(layer, slot, e.target.value)}
                    className="h-7 text-xs px-1.5 w-full" placeholder="—" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
