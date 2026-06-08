import { riskColor } from "../api";

/** Coloured risk pill with a soft transitioning background. */
export default function RiskBadge({ level, score, size = "md" }) {
  const c = riskColor(level);
  const pad = size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold transition-colors duration-500 ${c.soft} ${c.text} ${pad}`}
    >
      <span className={`h-2 w-2 rounded-full ${c.bg}`} />
      {level}
      {typeof score === "number" && <span className="opacity-70">· {score}</span>}
    </span>
  );
}
