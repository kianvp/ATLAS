import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import Reveal from "../components/Reveal";
import Building3D from "../components/Building3D";
import {
  IconBuilding,
  IconGauge,
  IconSparkles,
  IconCube,
  IconChart,
  IconUpload,
  IconAlert,
  IconCheck,
  IconLayers,
  IconClock,
  IconArrowLeft,
} from "../components/Icons";

/* count-up number used in the stats band */
function Counter({ to = 0, suffix = "" }) {
  const [n, setN] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (t) => {
        const p = Math.min(1, (t - start) / 1100);
        setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return (
    <span ref={ref}>
      {n}
      {suffix}
    </span>
  );
}

const FEATURES = [
  { icon: IconGauge, title: "AI Risk Scoring", text: "Every project scored 0–100 with a transparent, explainable rule engine — no black boxes.", color: "#E67E22" },
  { icon: IconChart, title: "Delay Prediction", text: "Planned-vs-actual timelines surface slippage early and forecast delay in days.", color: "#27AE60" },
  { icon: IconCube, title: "3D Progress Twin", text: "A live stacked-building model with crane, facades and floor-by-floor status.", color: "#3498DB" },
  { icon: IconUpload, title: "Site Updates", text: "Engineers log workers, materials, issues & photos — risk re-scores instantly.", color: "#9B59B6" },
  { icon: IconSparkles, title: "Sentinel Copilot", text: "Ask questions in plain English and combine filters across your whole portfolio.", color: "#E74C3C" },
  { icon: IconAlert, title: "Risk Radar", text: "Portfolio widgets flag at-risk and critical projects the moment they slip.", color: "#F1C40F" },
];

const STEPS = [
  { n: "01", title: "Add your buildings", text: "Register every tower in seconds — floors, workforce and timeline." },
  { n: "02", title: "Log site updates", text: "Daily reports from the field feed the engine with live signals." },
  { n: "03", title: "Act on insights", text: "Sentinel ranks risk and recommends the fixes that matter most." },
];

export default function Landing() {
  const [summary, setSummary] = useState({ total: 5, atRisk: 3, avgRisk: 42, totalDelay: 106 });

  useEffect(() => {
    api.getSummary().then(setSummary).catch(() => {});
  }, []);

  return (
    <div className="min-h-screen overflow-x-hidden bg-brand-navy text-white">
      {/* ---------- NAV ---------- */}
      <nav className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-brand-navy/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-orange shadow-lg shadow-brand-orange/30">
              <IconBuilding size={22} />
            </div>
            <div>
              <div className="text-lg font-extrabold leading-none">ATLAS</div>
              <div className="text-[10px] font-medium uppercase tracking-widest text-white/40">
                Risk Intelligence
              </div>
            </div>
          </div>
          <div className="hidden items-center gap-8 text-sm font-medium text-white/70 md:flex">
            <a href="#features" className="transition hover:text-white">Features</a>
            <a href="#how" className="transition hover:text-white">How it works</a>
            <a href="#demo" className="transition hover:text-white">3D Demo</a>
          </div>
          <Link to="/dashboard" className="btn-primary !py-2">
            Launch Dashboard
          </Link>
        </div>
      </nav>

      {/* ---------- HERO ---------- */}
      <header className="relative flex min-h-screen items-center overflow-hidden px-5 pt-24">
        {/* animated background blobs */}
        <div className="pointer-events-none absolute inset-0">
          <div className="absolute -left-20 top-20 h-96 w-96 rounded-full bg-brand-orange/30 blur-3xl animate-float-slow" />
          <div className="absolute right-0 top-40 h-80 w-80 rounded-full bg-risk-green/20 blur-3xl animate-float" />
          <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl animate-float-slow" />
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)",
              backgroundSize: "44px 44px",
            }}
          />
        </div>

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-2">
          <div>
            <div className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold text-white/80">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-risk-green opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-risk-green" />
              </span>
              AI-powered delay & risk monitoring
            </div>

            <h1 className="mt-6 text-5xl font-extrabold leading-[1.05] tracking-tight animate-fade-up sm:text-6xl" style={{ animationDelay: "80ms" }}>
              Stop delays
              <br />
              <span
                className="bg-gradient-to-r from-brand-orange via-amber-400 to-risk-green bg-clip-text text-transparent"
                style={{ backgroundSize: "200% auto", animation: "gradient-x 6s ease infinite" }}
              >
                before they happen.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/60 animate-fade-up" style={{ animationDelay: "160ms" }}>
              ATLAS turns daily site data into live risk scores, delay forecasts and a
              3D progress twin — so construction managers always know which tower needs
              attention next.
            </p>

            <div className="mt-8 flex flex-wrap gap-4 animate-fade-up" style={{ animationDelay: "240ms" }}>
              <Link to="/dashboard" className="btn-primary !px-6 !py-3 text-base">
                <IconGauge size={18} /> Open the Dashboard
              </Link>
              <Link to="/manage" className="btn !px-6 !py-3 text-base border border-white/20 text-white hover:bg-white/10">
                <IconBuilding size={18} /> Add your buildings
              </Link>
            </div>

            <div className="mt-10 flex items-center gap-6 text-sm text-white/50 animate-fade-up" style={{ animationDelay: "320ms" }}>
              <span className="flex items-center gap-2"><IconCheck size={16} className="text-risk-green" /> No setup</span>
              <span className="flex items-center gap-2"><IconCheck size={16} className="text-risk-green" /> Explainable AI</span>
              <span className="flex items-center gap-2"><IconCheck size={16} className="text-risk-green" /> Live 3D</span>
            </div>
          </div>

          {/* hero 3D */}
          <div className="relative animate-fade-up" style={{ animationDelay: "200ms" }}>
            <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-brand-orange/30 to-risk-green/20 blur-2xl" />
            <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 shadow-2xl">
              <Building3D totalFloors={16} completedFloors={11} height={440} />
            </div>
            <div className="absolute -bottom-5 -left-5 rounded-2xl border border-white/10 bg-white/95 px-4 py-3 text-brand-navy shadow-xl animate-float">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-brand-navy/50">Live risk</div>
              <div className="flex items-center gap-2 text-lg font-extrabold">
                <span className="h-2.5 w-2.5 rounded-full bg-risk-red" /> 75 / 100
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* ---------- STATS BAND ---------- */}
      <section className="relative border-y border-white/10 bg-white/[0.03] py-12">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-5 text-center md:grid-cols-4">
          {[
            { v: summary.total, s: "", l: "Active projects", I: IconLayers },
            { v: summary.atRisk, s: "", l: "Flagged at risk", I: IconAlert },
            { v: summary.avgRisk, s: "", l: "Avg risk score", I: IconGauge },
            { v: summary.totalDelay, s: "d", l: "Delay forecast", I: IconClock },
          ].map((x, i) => (
            <Reveal key={i} delay={i * 90}>
              <x.I size={22} className="mx-auto mb-2 text-brand-orange" />
              <div className="text-4xl font-extrabold">
                <Counter to={x.v} suffix={x.s} />
              </div>
              <div className="mt-1 text-sm text-white/50">{x.l}</div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- FEATURES ---------- */}
      <section id="features" className="mx-auto max-w-7xl px-5 py-24">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-bold uppercase tracking-widest text-brand-orange">Capabilities</span>
          <h2 className="mt-3 text-4xl font-extrabold tracking-tight">Everything a site manager needs</h2>
          <p className="mt-4 text-white/55">One workspace for progress, risk, delays and the 3D picture — kept in sync automatically.</p>
        </Reveal>

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={(i % 3) * 90}>
              <div className="group h-full rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition-all duration-300 hover:-translate-y-1.5 hover:border-white/20 hover:bg-white/[0.06]">
                <div
                  className="grid h-12 w-12 place-items-center rounded-xl transition-transform duration-300 group-hover:scale-110"
                  style={{ background: f.color + "22", color: f.color }}
                >
                  <f.icon size={24} />
                </div>
                <h3 className="mt-5 text-lg font-bold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/55">{f.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------- HOW IT WORKS ---------- */}
      <section id="how" className="border-y border-white/10 bg-white/[0.03] py-24">
        <div className="mx-auto max-w-6xl px-5">
          <Reveal className="text-center">
            <span className="text-sm font-bold uppercase tracking-widest text-brand-orange">Workflow</span>
            <h2 className="mt-3 text-4xl font-extrabold tracking-tight">Up and running in three steps</h2>
          </Reveal>
          <div className="mt-14 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 120}>
                <div className="relative h-full rounded-2xl border border-white/10 bg-brand-navyLight p-7">
                  <div className="text-5xl font-extrabold text-brand-orange/25">{s.n}</div>
                  <h3 className="mt-3 text-xl font-bold">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/55">{s.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- 3D DEMO ---------- */}
      <section id="demo" className="mx-auto max-w-7xl px-5 py-24">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <span className="text-sm font-bold uppercase tracking-widest text-brand-orange">Digital twin</span>
            <h2 className="mt-3 text-4xl font-extrabold tracking-tight">See progress, floor by floor</h2>
            <p className="mt-4 text-white/60">
              Each floor is colour-coded by status — completed, in-progress or not started —
              with a working tower crane, glass facades and rooftop details. Drag to orbit,
              scroll to zoom.
            </p>
            <ul className="mt-6 space-y-3">
              {["Green = completed floors", "Orange = floor under construction", "Gray = not started yet"].map((t) => (
                <li key={t} className="flex items-center gap-3 text-white/70">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-risk-green/20 text-risk-green">
                    <IconCheck size={14} />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
            <Link to="/dashboard" className="btn-primary mt-8 !px-6 !py-3">
              <IconCube size={18} /> Explore the live model
            </Link>
          </Reveal>
          <Reveal delay={120}>
            <div className="overflow-hidden rounded-[1.75rem] border border-white/10 shadow-2xl">
              <Building3D totalFloors={22} completedFloors={9} height={460} />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="px-5 pb-24">
        <Reveal className="mx-auto max-w-5xl">
          <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-gradient-to-br from-brand-orange to-brand-orangeDark p-12 text-center shadow-2xl">
            <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/15 blur-2xl animate-float" />
            <h2 className="text-4xl font-extrabold tracking-tight">Ready to de-risk your sites?</h2>
            <p className="mx-auto mt-3 max-w-lg text-white/90">
              Jump into the live dashboard or add your first building — no sign-up required.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link to="/dashboard" className="btn !px-7 !py-3.5 bg-brand-navy text-white hover:bg-brand-navyLight text-base">
                <IconGauge size={18} /> Launch Dashboard
              </Link>
              <Link to="/manage" className="btn !px-7 !py-3.5 bg-white text-brand-navy hover:bg-white/90 text-base">
                <IconBuilding size={18} /> Add Buildings
              </Link>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---------- FOOTER ---------- */}
      <footer className="border-t border-white/10 px-5 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-sm text-white/40 sm:flex-row">
          <div className="flex items-center gap-2">
            <div className="grid h-7 w-7 place-items-center rounded-lg bg-brand-orange">
              <IconBuilding size={15} />
            </div>
            <span className="font-bold text-white/70">ATLAS</span>
            <span>· AI Construction Risk Intelligence</span>
          </div>
          <span>Built for construction managers. Demo build.</span>
        </div>
      </footer>
    </div>
  );
}
