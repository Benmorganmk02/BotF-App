import { AlignmentStatus } from '../../utils/alignment';
import { cn } from '@/lib/utils';

interface Rule { badge: string; badgeColor: string; text: string; }

function getRules(status: AlignmentStatus): Rule[] {
  if (!status.bonusesActive) return [];
  const { dominantType, isBalanced } = status;
  if (isBalanced) return [
    { badge: 'F', badgeColor: 'bg-green-600', text: 'First modifier on highest alignment is free' },
    { badge: 'N', badgeColor: 'bg-purple-600', text: 'Any Force Nexus: roll d20 + (FM level)d6 to regain FP' },
    { badge: 'D', badgeColor: 'bg-amber-600', text: 'Out of FP: spend 1 DP, roll d20 to regain FP' },
  ];
  if (dominantType === 'light') return [
    { badge: 'F', badgeColor: 'bg-green-600', text: 'First modifier to a Light Side ability is free' },
    { badge: 'R', badgeColor: 'bg-red-600', text: 'First modifier to Dark Side abilities costs double' },
    { badge: 'N', badgeColor: 'bg-purple-600', text: 'Light Side Nexus: roll d20 + (FM level)d6 to regain FP' },
  ];
  if (dominantType === 'dark') return [
    { badge: 'F', badgeColor: 'bg-green-600', text: 'First modifier to Dark Side abilities is free' },
    { badge: 'R', badgeColor: 'bg-red-600', text: 'First modifier to Light Side abilities costs double' },
    { badge: 'N', badgeColor: 'bg-purple-600', text: 'Dark Force Nexus: roll d20 + (FM level)d6 to regain FP' },
  ];
  return [{ badge: 'F', badgeColor: 'bg-green-600', text: 'First modifier for Neutral Force abilities is free' }];
}

export default function AlignmentRulesPanel({ status }: { status: AlignmentStatus }) {
  const rules = getRules(status);
  return (
    <div className="rounded-lg border border-border bg-card p-3 space-y-2 min-w-[200px]">
      <p className="text-xs font-semibold text-foreground">Active Rules — {status.label}</p>
      {!status.bonusesActive && (
        <p className="text-xs text-muted-foreground italic">
          {status.dominantType === 'none'
            ? 'No alignment bonuses while two alignments are tied.'
            : `Alignment bonuses activate at 50+ points. (Highest: ${status.highestValue})`}
        </p>
      )}
      {rules.map((r, i) => (
        <div key={i} className="flex gap-2 items-start">
          <span className={cn('text-xs font-bold text-white w-5 h-5 rounded flex items-center justify-center shrink-0 mt-0.5', r.badgeColor)}>{r.badge}</span>
          <span className="text-xs text-muted-foreground">{r.text}</span>
        </div>
      ))}
      {status.bonusesActive && rules.length === 0 && (
        <p className="text-xs text-muted-foreground italic">No special bonuses for this alignment.</p>
      )}
    </div>
  );
}
