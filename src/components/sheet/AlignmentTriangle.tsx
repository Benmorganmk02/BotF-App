import { useMemo } from 'react';
import { DominantType } from '../../utils/alignment';

interface Props { light: number; neutral: number; dark: number; dominantType: DominantType; isBalanced: boolean; }

const VL = { x: 30, y: 30 }; const VD = { x: 210, y: 30 }; const VN = { x: 120, y: 175 };
const CENTER = { x: (VL.x + VD.x + VN.x) / 3, y: (VL.y + VD.y + VN.y) / 3 };

function scaleFrom(v: { x: number; y: number }, s: number) {
  return { x: CENTER.x + (v.x - CENTER.x) * s, y: CENTER.y + (v.y - CENTER.y) * s };
}

export default function AlignmentTriangle({ light, neutral, dark, dominantType, isBalanced }: Props) {
  const dotPos = useMemo(() => {
    const total = light + neutral + dark;
    if (total === 0) return CENTER;
    return {
      x: (VL.x * light + VN.x * neutral + VD.x * dark) / total,
      y: (VL.y * light + VN.y * neutral + VD.y * dark) / total,
    };
  }, [light, neutral, dark]);

  const dotColor = isBalanced ? '#22c55e' : dominantType === 'light' ? '#60a5fa' : dominantType === 'dark' ? '#f87171' : dominantType === 'neutral' ? '#9ca3af' : '#d1d5db';
  const IL = scaleFrom(VL, 0.3); const ID = scaleFrom(VD, 0.3); const IN = scaleFrom(VN, 0.3);

  return (
    <svg viewBox="0 0 240 210" className="w-full max-w-xs mx-auto">
      {[VL, VD, VN].map((v, i) => (
        <line key={i} x1={CENTER.x} y1={CENTER.y} x2={v.x} y2={v.y} stroke="currentColor" strokeOpacity="0.15" strokeWidth="1" />
      ))}
      <polygon points={`${VL.x},${VL.y} ${VD.x},${VD.y} ${VN.x},${VN.y}`} fill="currentColor" fillOpacity="0.05" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" />
      <polygon points={`${IL.x},${IL.y} ${ID.x},${ID.y} ${IN.x},${IN.y}`} fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="4 3" />
      <text x={VL.x} y={VL.y - 10} fill="#60a5fa" fontSize="10" textAnchor="middle" fontWeight="bold">LIGHT</text>
      <text x={VD.x} y={VD.y - 10} fill="#f87171" fontSize="10" textAnchor="middle" fontWeight="bold">DARK</text>
      <text x={VN.x} y={VN.y + 16} fill="#9ca3af" fontSize="10" textAnchor="middle" fontWeight="bold">NEUTRAL</text>
      <circle cx={dotPos.x} cy={dotPos.y} r="7" fill={dotColor} stroke="white" strokeWidth="1.5" opacity="0.9" />
    </svg>
  );
}
