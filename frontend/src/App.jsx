import { useState } from "react";
import { Routes, Route, NavLink, useLocation, Outlet } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import ChatPanel from "./components/ChatPanel";
import CompanyGate from "./components/CompanyGate";
import Landing from "./pages/Landing";
import Dashboard from "./pages/Dashboard";
import ProjectDetail from "./pages/ProjectDetail";
import SiteUpdate from "./pages/SiteUpdate";
import ManageBuildings from "./pages/ManageBuildings";
import { useCompany } from "./company.jsx";
import {
  IconDashboard,
  IconUpload,
  IconSparkles,
  IconBuilding,
} from "./components/Icons";

/* App shell shared by all in-product pages (everything except the landing page) */
function AppLayout() {
  const [chatOpen, setChatOpen] = useState(false);
  const location = useLocation();
  const { company } = useCompany();

  // gate: must pick a company before using the workspace
  if (!company) return <CompanyGate />;

  return (
    <div className="flex min-h-screen bg-brand-gray">
      <Sidebar onOpenChat={() => setChatOpen(true)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-black/5 bg-white/80 px-5 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-2 lg:hidden">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-brand-orange">
              <IconBuilding size={18} className="text-white" />
            </div>
            <span className="font-extrabold text-brand-navy">ATLAS</span>
          </div>

          <div className="hidden lg:block">
            <span className="text-sm font-semibold text-brand-navy">
              AI Construction Delay & Risk Intelligence
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-risk-green sm:flex">
              <span className="h-2 w-2 animate-pulse rounded-full bg-risk-green" />
              System operational
            </div>
            <button onClick={() => setChatOpen(true)} className="btn-primary !py-2">
              <IconSparkles size={16} /> Ask Sentinel
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-8">
          <div className="mx-auto max-w-7xl">
            <Outlet />
          </div>
        </main>
      </div>

      {/* mobile bottom nav */}
      <nav className="fixed bottom-0 left-0 z-30 flex w-full items-center justify-around border-t border-black/5 bg-white/90 px-2 py-2 backdrop-blur-md lg:hidden">
        <MobileLink to="/dashboard" icon={IconDashboard} label="Dashboard" active={location.pathname === "/dashboard"} />
        <MobileLink to="/manage" icon={IconBuilding} label="Buildings" active={location.pathname === "/manage"} />
        <MobileLink to="/upload" icon={IconUpload} label="Update" active={location.pathname === "/upload"} />
        <button
          onClick={() => setChatOpen(true)}
          className="flex flex-col items-center gap-0.5 px-3 py-1 text-brand-navy/50"
        >
          <IconSparkles size={20} />
          <span className="text-[10px] font-semibold">Sentinel</span>
        </button>
      </nav>

      <ChatPanel open={chatOpen} onClose={() => setChatOpen(false)} />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/project/:id" element={<ProjectDetail />} />
        <Route path="/upload" element={<SiteUpdate />} />
        <Route path="/manage" element={<ManageBuildings />} />
      </Route>
    </Routes>
  );
}

function MobileLink({ to, icon: Icon, label, active }) {
  return (
    <NavLink
      to={to}
      className={`flex flex-col items-center gap-0.5 px-3 py-1 ${
        active ? "text-brand-orange" : "text-brand-navy/50"
      }`}
    >
      <Icon size={20} />
      <span className="text-[10px] font-semibold">{label}</span>
    </NavLink>
  );
}
