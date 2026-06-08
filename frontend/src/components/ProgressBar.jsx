import { useEffect, useState } from "react";

/** Animated progress bar — fills from 0 to `value` on mount. */
export default function ProgressBar({ value = 0, color = "#E67E22", height = 8, planned }) {
  const [w, setW] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setW(value), 80);
    return () => clearTimeout(t);
  }, [value]);

  return (
    <div className="relative w-full rounded-full bg-black/5" style={{ height }}>
      {/* planned marker */}
      {typeof planned === "number" && (
        <div
          className="absolute top-1/2 z-10 -translate-y-1/2"
          style={{ left: `${Math.min(100, planned)}%` }}
          title={`Planned: ${planned}%`}
        >
          <div className="h-3 w-0.5 -translate-x-1/2 rounded bg-brand-navy/40" style={{ height: height + 6 }} />
        </div>
      )}
      <div
        className="progress-fill h-full rounded-full"
        style={{ width: `${w}%`, background: color }}
      />
    </div>
  );
}
