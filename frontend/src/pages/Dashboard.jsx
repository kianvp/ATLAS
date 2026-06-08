import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import ProjectCard from "../components/ProjectCard";
import SummaryWidget from "../components/SummaryWidget";
import { SkeletonCard } from "../components/Loader";
import {
  IconLayers,
  IconAlert,
  IconGauge,
  IconClock,
  IconRefresh,
  IconBuilding,
} from "../components/Icons";

export default function Dashboard() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastSync, setLastSync] = useState(new Date());
  const [filter, setFilter] = useState("all");

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const [p, s] = await Promise.all([api.getProjects(), api.getSummary()]);
      setProjects(p);
      setSummary(s);
      setLastSync(new Date());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Dashboard refresh simulation — auto re-sync every 25s
  useEffect(() => {
    const id = setInterval(() => load(true), 25000);
    return () => clearInterval(id);
  }, [load]);

  const filtered = projects.filter((p) => {
    if (filter === "all") return true;
    if (filter === "risk") return p.risk.level !== "Green";
    return p.risk.level.toLowerCase() === filter;
  });

  return (
    <div className="space-y-6">
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-brand-navy">Project Overview</h1>
          <p className="mt-1 text-sm text-brand-navy/50">
            Live delay & risk intelligence across your construction portfolio
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-brand-navy/40">
            Synced {lastSync.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </span>
          <button onClick={() => load(true)} className="btn-ghost" disabled={refreshing}>
            <IconRefresh size={16} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {/* summary widgets */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading || !summary ? (
          [...Array(4)].map((_, i) => <div key={i} className="card h-[88px] animate-pulse" />)
        ) : (
          <>
            <SummaryWidget icon={IconLayers} label="Total projects" value={summary.total} accent="navy" />
            <SummaryWidget
              icon={IconAlert}
              label="At-risk projects"
              value={summary.atRisk}
              accent="red"
              hint={`${summary.red} critical`}
            />
            <SummaryWidget
              icon={IconGauge}
              label="Average risk score"
              value={summary.avgRisk}
              suffix="/100"
              accent="orange"
            />
            <SummaryWidget
              icon={IconClock}
              label="Total predicted delay"
              value={summary.totalDelay}
              suffix="d"
              accent="navy"
              hint={`Avg progress ${summary.avgProgress}%`}
            />
          </>
        )}
      </div>

      {/* filter tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { k: "all", label: "All" },
          { k: "risk", label: "At risk" },
          { k: "red", label: "Critical" },
          { k: "yellow", label: "Warning" },
          { k: "green", label: "On track" },
        ].map((t) => (
          <button
            key={t.k}
            onClick={() => setFilter(t.k)}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${
              filter === t.k
                ? "bg-brand-navy text-white"
                : "bg-white text-brand-navy/60 border border-black/10 hover:bg-brand-gray"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* empty company → onboarding CTA */}
      {!loading && projects.length === 0 ? (
        <div className="card grid place-items-center gap-3 p-14 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-orange/10 text-brand-orange">
            <IconBuilding size={30} />
          </div>
          <h3 className="text-lg font-bold text-brand-navy">No buildings yet</h3>
          <p className="max-w-sm text-sm text-brand-navy/55">
            Add your towers and project sites to start tracking progress, risk and delays.
          </p>
          <button onClick={() => navigate("/manage")} className="btn-primary mt-1">
            <IconBuilding size={16} /> Add your first building
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {loading
              ? [...Array(6)].map((_, i) => <SkeletonCard key={i} />)
              : filtered.map((p, i) => <ProjectCard key={p.id} project={p} index={i} />)}
          </div>
          {!loading && filtered.length === 0 && (
            <div className="card grid place-items-center p-12 text-center text-brand-navy/50">
              No projects match this filter.
            </div>
          )}
        </>
      )}
    </div>
  );
}
