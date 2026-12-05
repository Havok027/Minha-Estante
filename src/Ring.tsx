import { ACCENT } from "./theme";

interface Props {
  value: number;
  goal: number;
  label: string;
  size?: number;
}

export default function Ring({ value, goal, label, size = 120 }: Props) {
  const r = 46;
  const c = 2 * Math.PI * r;
  const pct = goal > 0 ? Math.min(1, value / goal) : 0;
  return (
    <div className="ms-ring" style={{ width: size, height: size }}>
      <svg viewBox="0 0 110 110" width={size} height={size}>
        <circle cx="55" cy="55" r={r} fill="none" stroke="#2a2c38" strokeWidth="11" />
        <circle
          cx="55" cy="55" r={r} fill="none" stroke={ACCENT} strokeWidth="11" strokeLinecap="round"
          strokeDasharray={`${c * pct} ${c}`} transform="rotate(-90 55 55)"
        />
      </svg>
      <div className="ms-ring-c">
        <b>{value}</b>
        <span>{label}</span>
      </div>
    </div>
  );
}
