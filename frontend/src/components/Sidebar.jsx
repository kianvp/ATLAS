import { NavLink, Link } from "react-router-dom";
import { useCompany } from "../company.jsx";
import {
  IconDashboard,
  IconUpload,
  IconBuilding,
  IconGauge,
  IconArrowLeft,
} from "./Icons";

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: IconDashboard, end: true },
  { to: "/manage", label: "Buildings", icon: IconBuilding },
  { to: "/upload", label: "Site Update", icon: IconUpload },
];

export default function Sidebar({ onOpenChat }) {
  const { company, setCompany } = useCompany();
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-brand-navy px-4 py-6 text-white/90 lg:flex">
      {/* Brand → back to landing */}
      <Link to="/" className="mb-8 flex items-center gap-3 px-2 transition hover:opacity-90">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-orange shadow-lg shadow-brand-orange/30">
          <IconBuilding size={22} className="text-white" />
        </div>
        <div>
          <div className="text-lg font-extrabold leading-none tracking-tight">ATLAS</div>
          <div className="text-[10px] font-medium uppercase tracking-widest text-white/40">
            Risk Intelligence
          </div>
        </div>
      </Link>

      {/* Nav */}
      <nav className="flex flex-col gap-1">
        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-white/30">
          Workspace
        </div>
        {nav.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                isActive
                  ? "bg-brand-orange text-white shadow-lg shadow-brand-orange/20"
                  : "text-white/70 hover:bg-white/5 hover:text-white"
              }`
            }
          >
            <Icon size={19} />
            {label}
          </NavLink>
        ))}

        <button
          onClick={onOpenChat}
          className="group mt-1 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/70 transition-all hover:bg-white/5 hover:text-white"
        >
          <IconGauge size={19} />
          Sentinel AI
          <span className="ml-auto rounded-md bg-brand-orange/20 px-1.5 py-0.5 text-[10px] font-bold text-brand-orange">
            AI
          </span>
        </button>

        <NavLink
          to="/"
          className="mt-3 flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-white/40 transition-all hover:bg-white/5 hover:text-white/70"
        >
          <IconArrowLeft size={15} />
          Back to home
        </NavLink>
      </nav>

      {/* Active company + switch */}
      <div className="mt-auto space-y-3">
        {company && (
          <div className="rounded-xl bg-white/5 p-3">
            <div className="flex items-center gap-2.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-orange/20 font-extrabold text-brand-orange">
                {company.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-bold text-white">{company.name}</div>
                <div className="text-[10px] uppercase tracking-wide text-white/40">Active company</div>
              </div>
            </div>
            <button
              onClick={() => setCompany(null)}
              className="mt-2.5 w-full rounded-lg border border-white/10 px-2 py-1.5 text-[11px] font-semibold text-white/60 transition hover:bg-white/10 hover:text-white"
            >
              Switch company
            </button>
          </div>
        )}
        <div className="rounded-xl bg-white/5 p-4">
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
            Live monitoring
          </div>
          <p className="text-[11px] leading-relaxed text-white/40">
            Risk engine syncing site data in real time.
          </p>
        </div>
      </div>
    </aside>
  );
}
