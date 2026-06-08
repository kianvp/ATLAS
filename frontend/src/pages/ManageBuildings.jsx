import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, riskColor } from "../api";
import RiskBadge from "../components/RiskBadge";
import ProgressBar from "../components/ProgressBar";
import { Spinner } from "../components/Loader";
import {
  IconBuilding,
  IconLayers,
  IconUsers,
  IconCheck,
  IconPin,
  IconAlert,
} from "../components/Icons";

const EMPTY = {
  name: "",
  location: "",
  totalFloors: 12,
  completedFloors: 0,
  workers: "",
  expectedWorkers: "",
  plannedProgress: "",
  materialsStatus: "Adequate",
  issues: "",
  targetDate: "",
};

export default function ManageBuildings() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState("");

  const load = () => {
    setLoading(true);
    api
      .getProjects()
      .then(setProjects)
      .catch(console.error)
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const set = (k) => (e) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const flash = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2600);
  };

  const reset = () => {
    setForm(EMPTY);
    setEditingId(null);
  };

  const startEdit = (p) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      location: p.location,
      totalFloors: p.totalFloors,
      completedFloors: p.completedFloors,
      workers: p.workers,
      expectedWorkers: p.expectedWorkers,
      plannedProgress: p.plannedProgress,
      materialsStatus: p.materialsStatus,
      issues: (p.issues || []).join(", "),
      targetDate: p.targetDate || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return flash("⚠️ Building name is required");
    setSaving(true);
    const payload = {
      ...form,
      totalFloors: Number(form.totalFloors),
      completedFloors: Number(form.completedFloors),
      workers: form.workers === "" ? 0 : Number(form.workers),
      expectedWorkers: form.expectedWorkers === "" ? 0 : Number(form.expectedWorkers),
      plannedProgress: form.plannedProgress === "" ? undefined : Number(form.plannedProgress),
    };
    try {
      if (editingId) {
        await api.updateProject(editingId, payload);
        flash("✅ Building updated");
      } else {
        await api.createProject(payload);
        flash("✅ Building added");
      }
      reset();
      load();
    } catch {
      flash("❌ Save failed — is the backend running?");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    try {
      await api.deleteProject(p.id);
      flash("🗑️ Building deleted");
      if (editingId === p.id) reset();
      load();
    } catch {
      flash("❌ Delete failed");
    }
  };

  const derivedProgress =
    form.totalFloors > 0
      ? Math.round((Number(form.completedFloors) / Number(form.totalFloors)) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-brand-navy">Manage Buildings</h1>
          <p className="mt-1 text-sm text-brand-navy/50">
            Add, edit or remove the towers in your portfolio. Risk re-scores automatically.
          </p>
        </div>
        <span className="rounded-full bg-brand-navy px-3 py-1.5 text-sm font-semibold text-white">
          {projects.length} buildings
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        {/* ---- FORM ---- */}
        <form onSubmit={submit} className="card sticky top-20 h-fit space-y-4 p-6 lg:col-span-2">
          <div className="flex items-center gap-2">
            <div className="grid h-9 w-9 place-items-center rounded-lg bg-brand-orange text-white">
              <IconBuilding size={18} />
            </div>
            <h2 className="font-bold text-brand-navy">{editingId ? "Edit building" : "Add a building"}</h2>
          </div>

          <div>
            <label className="label">Building name *</label>
            <input className="input" placeholder="e.g. Tower F" value={form.name} onChange={set("name")} />
          </div>
          <div>
            <label className="label">Location</label>
            <input className="input" placeholder="e.g. Gachibowli, Hyderabad" value={form.location} onChange={set("location")} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Total floors</label>
              <input type="number" min="1" className="input" value={form.totalFloors} onChange={set("totalFloors")} />
            </div>
            <div>
              <label className="label">Floors completed</label>
              <input
                type="number"
                min="0"
                max={form.totalFloors}
                className="input"
                value={form.completedFloors}
                onChange={set("completedFloors")}
              />
            </div>
          </div>

          {/* live progress preview */}
          <div className="rounded-xl bg-brand-gray p-3">
            <div className="mb-1.5 flex justify-between text-xs font-medium text-brand-navy/60">
              <span>Derived progress</span>
              <span className="font-bold text-brand-navy">{derivedProgress}%</span>
            </div>
            <ProgressBar value={derivedProgress} color="#E67E22" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Workers on site</label>
              <input type="number" min="0" className="input" placeholder="0" value={form.workers} onChange={set("workers")} />
            </div>
            <div>
              <label className="label">Expected workers</label>
              <input type="number" min="0" className="input" placeholder="0" value={form.expectedWorkers} onChange={set("expectedWorkers")} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Planned %</label>
              <input type="number" min="0" max="100" className="input" placeholder="auto" value={form.plannedProgress} onChange={set("plannedProgress")} />
            </div>
            <div>
              <label className="label">Target date</label>
              <input type="date" className="input" value={form.targetDate} onChange={set("targetDate")} />
            </div>
          </div>

          <div>
            <label className="label">Materials status</label>
            <input className="input" placeholder="e.g. Adequate / cement delayed" value={form.materialsStatus} onChange={set("materialsStatus")} />
          </div>

          <div>
            <label className="label">Known issues</label>
            <textarea
              rows={2}
              className="input resize-none"
              placeholder="Comma separated — e.g. rain, labour shortage"
              value={form.issues}
              onChange={set("issues")}
            />
            <p className="mt-1 text-[11px] text-brand-navy/40">Keywords feed the AI risk engine.</p>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="submit" className="btn-primary flex-1" disabled={saving}>
              {saving ? "Saving…" : editingId ? "Update building" : "Add building"}
            </button>
            {editingId && (
              <button type="button" onClick={reset} className="btn-ghost">
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* ---- LIST ---- */}
        <div className="space-y-3 lg:col-span-3">
          {loading ? (
            <div className="card grid place-items-center p-12">
              <Spinner label="Loading buildings" />
            </div>
          ) : projects.length === 0 ? (
            <div className="card grid place-items-center gap-2 p-12 text-center text-brand-navy/50">
              <IconBuilding size={32} className="text-brand-navy/20" />
              No buildings yet — add your first one on the left.
            </div>
          ) : (
            projects.map((p, i) => {
              const c = riskColor(p.risk.level);
              return (
                <div
                  key={p.id}
                  className={`card animate-fade-in flex flex-col gap-4 p-5 sm:flex-row sm:items-center ${
                    editingId === p.id ? "ring-2 ring-brand-orange" : ""
                  }`}
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="truncate text-lg font-bold text-brand-navy">{p.name}</h3>
                      <RiskBadge level={p.risk.level} score={p.risk.score} size="sm" />
                    </div>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-brand-navy/50">
                      <IconPin size={12} /> {p.location}
                    </p>
                    <div className="mt-3 max-w-md">
                      <div className="mb-1 flex justify-between text-xs text-brand-navy/50">
                        <span>{p.progress}% complete</span>
                        <span>{p.completedFloors}/{p.totalFloors} floors</span>
                      </div>
                      <ProgressBar value={p.progress} planned={p.plannedProgress} color={c.hex} />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-4 text-xs text-brand-navy/60">
                      <span className="flex items-center gap-1"><IconUsers size={13} /> {p.workers}/{p.expectedWorkers} workers</span>
                      <span className="flex items-center gap-1"><IconLayers size={13} /> {p.totalFloors} floors</span>
                      <span className="flex items-center gap-1"><IconAlert size={13} /> {p.risk.predictedDelayDays}d delay</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2 sm:flex-col">
                    <button onClick={() => navigate(`/project/${p.id}`)} className="btn-ghost !px-3 !py-2 text-xs">
                      View
                    </button>
                    <button onClick={() => startEdit(p)} className="btn-ghost !px-3 !py-2 text-xs">
                      Edit
                    </button>
                    <button
                      onClick={() => remove(p)}
                      className="btn !px-3 !py-2 text-xs bg-red-50 text-risk-red hover:bg-red-100"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* toast */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-brand-navy px-5 py-3 text-sm font-semibold text-white shadow-2xl animate-fade-in">
          {toast}
        </div>
      )}
    </div>
  );
}
