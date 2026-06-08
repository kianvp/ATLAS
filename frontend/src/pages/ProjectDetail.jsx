import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import jsPDF from "jspdf";
import { api, riskColor } from "../api";
import { Spinner } from "../components/Loader";
import RiskBadge from "../components/RiskBadge";
import Building3D from "../components/Building3D";
import {
  IconArrowLeft,
  IconCube,
  IconChart,
  IconDownload,
  IconUsers,
  IconPackage,
  IconCloud,
  IconWrench,
  IconCalendar,
  IconFile,
  IconCheck,
  IconSparkles,
  IconAlert,
  IconPin,
} from "../components/Icons";

const RECO_ICONS = {
  users: IconUsers,
  package: IconPackage,
  cloud: IconCloud,
  wrench: IconWrench,
  calendar: IconCalendar,
  file: IconFile,
  check: IconCheck,
};

const SEVERITY = {
  high: "border-risk-red/30 bg-red-50 text-risk-red",
  medium: "border-risk-yellow/40 bg-amber-50 text-yellow-700",
  low: "border-risk-green/30 bg-emerald-50 text-risk-green",
};

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [show3D, setShow3D] = useState(true);

  useEffect(() => {
    setProject(null);
    api.getProject(id).then(setProject).catch(console.error);
  }, [id]);

  if (!project) {
    return (
      <div className="grid place-items-center py-32">
        <Spinner label="Loading project" />
      </div>
    );
  }

  const { risk } = project;
  const c = riskColor(risk.level);

  const exportPDF = () => {
    const doc = new jsPDF();
    const W = doc.internal.pageSize.getWidth();
    // header band
    doc.setFillColor(28, 31, 42);
    doc.rect(0, 0, W, 30, "F");
    doc.setTextColor(230, 126, 34);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(18);
    doc.text("ATLAS", 14, 14);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("AI Construction Delay & Risk Intelligence Report", 14, 22);

    let y = 44;
    doc.setTextColor(28, 31, 42);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(16);
    doc.text(project.name, 14, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(110, 110, 120);
    y += 7;
    doc.text(`${project.location}  ·  Generated ${new Date().toLocaleString()}`, 14, y);

    y += 12;
    doc.setTextColor(28, 31, 42);
    doc.setFontSize(11);
    const rows = [
      ["Risk level", `${risk.level}  (${risk.score}/100)`],
      ["Predicted delay", `${risk.predictedDelayDays} days`],
      ["Progress", `${project.progress}%  (planned ${project.plannedProgress}%)`],
      ["Floors complete", `${project.completedFloors} / ${project.totalFloors}`],
      ["Workers on site", `${project.workers} / ${project.expectedWorkers}`],
      ["Materials", project.materialsStatus],
    ];
    rows.forEach(([k, v]) => {
      doc.setFont("helvetica", "bold");
      doc.text(`${k}:`, 14, y);
      doc.setFont("helvetica", "normal");
      doc.text(String(v), 60, y);
      y += 7;
    });

    y += 5;
    doc.setFont("helvetica", "bold");
    doc.text("AI Assessment", 14, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(70, 70, 80);
    doc.splitTextToSize(project.explanation, W - 28).forEach((line) => {
      doc.text(line, 14, y);
      y += 5.5;
    });

    y += 6;
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(28, 31, 42);
    doc.text("Risk Factors", 14, y);
    y += 6;
    doc.setFontSize(10);
    risk.factors.forEach((f) => {
      doc.setFont("helvetica", "bold");
      doc.text(`• ${f.label} (+${f.impact})`, 16, y);
      y += 5;
      doc.setFont("helvetica", "normal");
      doc.setTextColor(70, 70, 80);
      doc.splitTextToSize(f.detail, W - 34).forEach((line) => {
        doc.text(line, 20, y);
        y += 5;
      });
      doc.setTextColor(28, 31, 42);
      y += 1;
    });

    y += 4;
    doc.setFont("helvetica", "bold");
    doc.text("Recommended Actions", 14, y);
    y += 6;
    doc.setFont("helvetica", "normal");
    risk.recommendations.forEach((r) => {
      doc.text(`• ${r.title}: ${r.detail}`, 16, y, { maxWidth: W - 30 });
      y += 7;
    });

    doc.save(`ATLAS_${project.name.replace(/\s+/g, "_")}_Report.pdf`);
  };

  return (
    <div className="space-y-6">
      {/* breadcrumb / header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button onClick={() => navigate(-1)} className="btn-ghost">
          <IconArrowLeft size={16} /> Back
        </button>
        <button onClick={exportPDF} className="btn-primary">
          <IconDownload size={16} /> Export PDF Report
        </button>
      </div>

      {/* title block */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-brand-navy">{project.name}</h1>
            <RiskBadge level={risk.level} score={risk.score} />
          </div>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-brand-navy/50">
            <IconPin size={14} /> {project.location} · Target {project.targetDate}
          </p>
        </div>
      </div>

      {/* top grid: chart + risk score */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* timeline chart */}
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <IconChart size={18} className="text-brand-orange" />
            <h2 className="font-bold text-brand-navy">Progress vs Planned Timeline</h2>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={project.timeline} margin={{ top: 5, right: 10, left: -18, bottom: 0 }}>
              <defs>
                <linearGradient id="gPlanned" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#1C1F2A" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#1C1F2A" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gActual" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E67E22" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#E67E22" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef0f3" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#9aa0ac" }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fontSize: 12, fill: "#9aa0ac" }}
                axisLine={false}
                tickLine={false}
                unit="%"
                domain={[0, 100]}
              />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: "1px solid #eef0f3", fontSize: 13 }}
                formatter={(v) => `${v}%`}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Area
                type="monotone"
                dataKey="planned"
                name="Planned"
                stroke="#1C1F2A"
                strokeWidth={2}
                fill="url(#gPlanned)"
                strokeDasharray="5 4"
              />
              <Area
                type="monotone"
                dataKey="actual"
                name="Actual"
                stroke="#E67E22"
                strokeWidth={2.5}
                fill="url(#gActual)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* risk score gauge */}
        <div className="card flex flex-col items-center justify-center p-5">
          <h2 className="mb-3 self-start font-bold text-brand-navy">Delay Risk Score</h2>
          <RiskGauge score={risk.score} color={c.hex} level={risk.level} />
          <div className="mt-4 grid w-full grid-cols-2 gap-3">
            <MiniStat label="Predicted delay" value={`${risk.predictedDelayDays}d`} accent={risk.level !== "Green"} />
            <MiniStat label="Behind plan" value={`${Math.max(0, risk.progressGap)}%`} accent={risk.progressGap > 0} />
          </div>
        </div>
      </div>

      {/* AI explanation */}
      <div className={`card border-l-4 p-5 ${risk.level === "Red" ? "border-l-risk-red" : risk.level === "Yellow" ? "border-l-risk-yellow" : "border-l-risk-green"}`}>
        <div className="mb-2 flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-brand-navy text-white">
            <IconSparkles size={16} />
          </div>
          <h2 className="font-bold text-brand-navy">Why is this project {risk.level === "Green" ? "on track" : "delayed"}?</h2>
        </div>
        <p className="text-sm leading-relaxed text-brand-navy/70">{project.explanation}</p>
      </div>

      {/* factors + recommendations */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <div className="mb-3 flex items-center gap-2">
            <IconAlert size={18} className="text-risk-red" />
            <h2 className="font-bold text-brand-navy">Risk Factors</h2>
          </div>
          <div className="space-y-2.5">
            {risk.factors.map((f, i) => (
              <div key={i} className={`rounded-xl border px-3.5 py-3 ${SEVERITY[f.severity] || SEVERITY.medium}`}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">{f.label}</span>
                  {f.impact > 0 && <span className="rounded-md bg-white/60 px-1.5 py-0.5 text-[11px] font-bold">+{f.impact}</span>}
                </div>
                <p className="mt-0.5 text-xs leading-relaxed opacity-80">{f.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <div className="mb-3 flex items-center gap-2">
            <IconCheck size={18} className="text-risk-green" />
            <h2 className="font-bold text-brand-navy">Recommended Actions</h2>
          </div>
          <div className="space-y-2.5">
            {risk.recommendations.map((r, i) => {
              const Icon = RECO_ICONS[r.icon] || IconCheck;
              return (
                <div key={i} className="flex gap-3 rounded-xl bg-brand-gray px-3.5 py-3">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-orange text-white">
                    <Icon size={17} />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-brand-navy">{r.title}</div>
                    <p className="text-xs leading-relaxed text-brand-navy/60">{r.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3D visualization */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-black/5 px-5 py-4">
          <div className="flex items-center gap-2">
            <IconCube size={18} className="text-brand-orange" />
            <h2 className="font-bold text-brand-navy">3D Building Progress</h2>
            <span className="text-xs text-brand-navy/40">
              {project.completedFloors} of {project.totalFloors} floors complete
            </span>
          </div>
          <button
            onClick={() => setShow3D((v) => !v)}
            className={`btn ${show3D ? "btn-primary" : "btn-ghost"}`}
          >
            <IconCube size={16} /> {show3D ? "Hide" : "View"} 3D Progress
          </button>
        </div>
        {show3D && (
          <div className="p-5">
            <Building3D
              totalFloors={project.totalFloors}
              completedFloors={project.completedFloors}
              height={420}
            />
          </div>
        )}
      </div>

      {/* recent site updates */}
      {project.updates && project.updates.length > 0 && (
        <div className="card p-5">
          <h2 className="mb-3 font-bold text-brand-navy">Recent Site Updates</h2>
          <div className="space-y-3">
            {project.updates.slice(0, 5).map((u) => (
              <div key={u.id} className="rounded-xl border border-black/5 p-3.5">
                <div className="flex items-center justify-between text-xs text-brand-navy/50">
                  <span>{new Date(u.createdAt).toLocaleString()}</span>
                  <span className="font-semibold">{u.workers} workers</span>
                </div>
                {u.workCompleted && <p className="mt-1 text-sm text-brand-navy/80">{u.workCompleted}</p>}
                {u.issues?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {u.issues.map((iss, k) => (
                      <span key={k} className="rounded-md bg-red-50 px-2 py-0.5 text-[11px] font-medium text-risk-red">
                        {iss}
                      </span>
                    ))}
                  </div>
                )}
                {u.photos?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {u.photos.map((src, k) => (
                      <img key={k} src={src} alt="site" className="h-16 w-16 rounded-lg object-cover" />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function RiskGauge({ score, color, level }) {
  const r = 52;
  const circ = 2 * Math.PI * r;
  const pct = Math.min(100, Math.max(0, score));
  const offset = circ - (pct / 100) * circ;
  return (
    <div className="relative grid place-items-center">
      <svg width="140" height="140" className="-rotate-90">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#eef0f3" strokeWidth="12" />
        <circle
          cx="70"
          cy="70"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(0.22,1,0.36,1)" }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-3xl font-extrabold text-brand-navy">{score}</span>
        <span className="text-[11px] font-semibold uppercase tracking-wide" style={{ color }}>
          {level}
        </span>
      </div>
    </div>
  );
}

function MiniStat({ label, value, accent }) {
  return (
    <div className="rounded-xl bg-brand-gray px-3 py-2 text-center">
      <div className={`text-lg font-extrabold ${accent ? "text-risk-red" : "text-brand-navy"}`}>{value}</div>
      <div className="text-[11px] font-medium text-brand-navy/50">{label}</div>
    </div>
  );
}
