import { useEffect, useState } from "react";
import { api } from "../api";
import { useCompany } from "../company.jsx";
import { Spinner } from "./Loader";
import { IconBuilding, IconArrowLeft, IconCheck, IconPin } from "./Icons";

/**
 * Onboarding gate — pick an existing construction company or create a new one.
 * Shown whenever no company is selected. No passwords (demo); selection is
 * remembered in this browser.
 */
export default function CompanyGate() {
  const { setCompany } = useCompany();
  const [companies, setCompanies] = useState(null);
  const [mode, setMode] = useState("pick"); // "pick" | "create"
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = () => {
    api
      .getCompanies()
      .then((list) => {
        setCompanies(list);
        if (list.length === 0) setMode("create");
      })
      .catch(() => setCompanies([]));
  };
  useEffect(load, []);

  const create = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setError("Please enter your company name.");
    setBusy(true);
    setError("");
    try {
      const company = await api.createCompany({ name: name.trim(), location: location.trim() });
      setCompany(company);
    } catch (err) {
      setError(err.message || "Could not create company.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-brand-navy px-5 py-12 text-white">
      {/* ambience */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -left-20 top-10 h-96 w-96 rounded-full bg-brand-orange/25 blur-3xl animate-float-slow" />
        <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-risk-green/15 blur-3xl animate-float" />
      </div>

      <div className="relative w-full max-w-md">
        <div className="mb-7 flex items-center gap-3">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-orange shadow-lg shadow-brand-orange/30">
            <IconBuilding size={26} />
          </div>
          <div>
            <div className="text-xl font-extrabold leading-none">ATLAS</div>
            <div className="text-[11px] font-medium uppercase tracking-widest text-white/40">
              Risk Intelligence
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-7 backdrop-blur-xl shadow-2xl">
          <h1 className="text-2xl font-extrabold tracking-tight">
            {mode === "pick" ? "Select your company" : "Set up your company"}
          </h1>
          <p className="mt-1.5 text-sm text-white/55">
            {mode === "pick"
              ? "Choose your construction company to open its dashboard."
              : "Create your workspace, then add your buildings."}
          </p>

          {companies === null ? (
            <div className="py-10">
              <Spinner label="Loading companies" />
            </div>
          ) : mode === "pick" ? (
            <>
              <div className="mt-5 max-h-72 space-y-2 overflow-y-auto pr-1">
                {companies.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCompany(c)}
                    className="group flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left transition hover:border-brand-orange hover:bg-white/[0.07]"
                  >
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-orange/20 font-extrabold text-brand-orange">
                      {c.name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-bold">{c.name}</div>
                      <div className="flex items-center gap-2 text-xs text-white/45">
                        {c.location && (
                          <span className="flex items-center gap-1">
                            <IconPin size={11} /> {c.location}
                          </span>
                        )}
                        <span>· {c.buildings} building{c.buildings === 1 ? "" : "s"}</span>
                      </div>
                    </div>
                    <span className="text-white/30 transition group-hover:text-brand-orange">→</span>
                  </button>
                ))}
              </div>

              <button
                onClick={() => setMode("create")}
                className="btn-primary mt-5 w-full"
              >
                + New company
              </button>
            </>
          ) : (
            <form onSubmit={create} className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-white/70">Company name *</label>
                <input
                  autoFocus
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/30"
                  placeholder="e.g. Alekhya Homes"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-white/70">Head office (optional)</label>
                <input
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder-white/30 outline-none transition focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/30"
                  placeholder="e.g. Hyderabad, India"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>

              {error && (
                <div className="rounded-xl bg-red-500/15 px-4 py-2.5 text-sm font-medium text-red-300">{error}</div>
              )}

              <button type="submit" className="btn-primary w-full" disabled={busy}>
                {busy ? "Creating…" : (
                  <>
                    <IconCheck size={16} /> Create & continue
                  </>
                )}
              </button>

              {companies.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMode("pick")}
                  className="flex w-full items-center justify-center gap-1.5 text-sm font-medium text-white/50 hover:text-white"
                >
                  <IconArrowLeft size={14} /> Back to company list
                </button>
              )}
            </form>
          )}
        </div>

        <p className="mt-5 text-center text-xs text-white/30">
          Each company has its own private set of buildings & risk data.
        </p>
      </div>
    </div>
  );
}
