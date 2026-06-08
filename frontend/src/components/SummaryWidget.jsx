import { useEffect, useState } from "react";

/** Animated count-up summary widget card. */
export default function SummaryWidget({ icon: Icon, label, value, suffix = "", accent = "navy", hint }) {
  const [n, setN] = useState(0);

  useEffect(() => {
    const target = Number(value) || 0;
    if (target === 0) return setN(0);
    let raf;
    const start = performance.now();
    const dur = 800;
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const accents = {
    navy: "bg-brand-navy text-white",
    orange: "bg-brand-orange text-white",
    red: "bg-risk-red text-white",
    green: "bg-risk-green text-white",
  };

  return (
    <div className="card flex items-center gap-4 p-5">
      <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${accents[accent]}`}>
        <Icon size={22} />
      </div>
      <div className="min-w-0">
        <div className="text-2xl font-extrabold leading-none text-brand-navy">
          {n}
          <span className="text-lg text-brand-navy/50">{suffix}</span>
        </div>
        <div className="mt-1 truncate text-xs font-medium text-brand-navy/50">{label}</div>
        {hint && <div className="mt-0.5 text-[11px] text-brand-navy/40">{hint}</div>}
      </div>
    </div>
  );
}
