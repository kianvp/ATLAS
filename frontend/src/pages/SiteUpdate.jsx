import { useEffect, useState } from "react";
import { api, riskColor } from "../api";
import RiskBadge from "../components/RiskBadge";
import { IconUpload, IconCheck, IconSparkles } from "../components/Icons";

export default function SiteUpdate() {
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState({
    projectId: "",
    workers: "",
    workCompleted: "",
    materialsUsed: "",
    issues: "",
  });
  const [photos, setPhotos] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getProjects().then((p) => {
      setProjects(p);
      if (p[0]) setForm((f) => ({ ...f, projectId: p[0].id }));
    });
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const onFiles = (e) => {
    const files = Array.from(e.target.files).slice(0, 6);
    setPhotos(files);
    setPreviews(files.map((f) => URL.createObjectURL(f)));
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);
    if (!form.projectId) return setError("Please select a project.");
    setSubmitting(true);
    try {
      const fd = new FormData();
      const proj = projects.find((p) => p.id === form.projectId);
      fd.append("projectId", form.projectId);
      fd.append("projectName", proj?.name || "");
      fd.append("workers", form.workers);
      fd.append("workCompleted", form.workCompleted);
      fd.append("materialsUsed", form.materialsUsed);
      fd.append("issues", form.issues);
      photos.forEach((p) => fd.append("photos", p));

      const res = await api.submitUpdate(fd);
      setResult(res);
      setForm((f) => ({ ...f, workers: "", workCompleted: "", materialsUsed: "", issues: "" }));
      setPhotos([]);
      setPreviews([]);
    } catch (err) {
      setError("Submission failed. Is the backend running?");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-brand-navy">Submit Site Update</h1>
        <p className="mt-1 text-sm text-brand-navy/50">
          Daily progress report from the site. ATLAS re-scores delay risk instantly.
        </p>
      </div>

      {projects.length === 0 ? (
        <div className="card grid place-items-center gap-3 p-14 text-center">
          <div className="grid h-16 w-16 place-items-center rounded-2xl bg-brand-orange/10 text-brand-orange">
            <IconUpload size={28} />
          </div>
          <h3 className="text-lg font-bold text-brand-navy">No buildings to report on yet</h3>
          <p className="max-w-sm text-sm text-brand-navy/55">
            Add a building first, then site engineers can log daily updates here.
          </p>
          <a href="/manage" className="btn-primary mt-1">Add a building</a>
        </div>
      ) : (
      <form onSubmit={submit} className="card space-y-5 p-6">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label className="label">Project</label>
            <select className="input" value={form.projectId} onChange={set("projectId")}>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.location}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Workers present today</label>
            <input
              type="number"
              min="0"
              className="input"
              placeholder="e.g. 65"
              value={form.workers}
              onChange={set("workers")}
            />
          </div>
        </div>

        <div>
          <label className="label">Work completed today</label>
          <textarea
            rows={3}
            className="input resize-none"
            placeholder="e.g. Completed slab casting on 9th floor, started column work…"
            value={form.workCompleted}
            onChange={set("workCompleted")}
          />
        </div>

        <div>
          <label className="label">Materials used / status</label>
          <input
            className="input"
            placeholder="e.g. 200 cement bags, steel delivery delayed"
            value={form.materialsUsed}
            onChange={set("materialsUsed")}
          />
        </div>

        <div>
          <label className="label">Issues faced</label>
          <textarea
            rows={2}
            className="input resize-none"
            placeholder="Comma or line separated — e.g. Heavy rain, crane breakdown, labour shortage"
            value={form.issues}
            onChange={set("issues")}
          />
          <p className="mt-1 text-[11px] text-brand-navy/40">
            Keywords like “rain”, “material delay”, “labour shortage” feed the AI risk engine.
          </p>
        </div>

        <div>
          <label className="label">Site photos</label>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-black/10 bg-brand-gray py-8 text-center transition hover:border-brand-orange">
            <IconUpload size={26} className="text-brand-navy/40" />
            <span className="text-sm font-medium text-brand-navy/60">
              Click to upload images (up to 6)
            </span>
            <input type="file" accept="image/*" multiple className="hidden" onChange={onFiles} />
          </label>
          {previews.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {previews.map((src, i) => (
                <img key={i} src={src} alt="preview" className="h-20 w-20 rounded-lg object-cover" />
              ))}
            </div>
          )}
        </div>

        {error && <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-risk-red">{error}</div>}

        <button type="submit" className="btn-primary w-full" disabled={submitting}>
          {submitting ? "Submitting…" : "Submit Update"}
        </button>
      </form>
      )}

      {/* result */}
      {result && (
        <div className="card animate-fade-in space-y-4 p-6">
          <div className="flex items-center gap-2 text-risk-green">
            <div className="grid h-8 w-8 place-items-center rounded-full bg-emerald-100">
              <IconCheck size={18} />
            </div>
            <span className="font-bold">Update submitted successfully</span>
          </div>

          {result.risk && (
            <div className="rounded-xl bg-brand-gray p-4">
              <div className="mb-2 flex items-center gap-2">
                <IconSparkles size={16} className="text-brand-orange" />
                <span className="font-bold text-brand-navy">Updated AI Risk Assessment</span>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <RiskBadge level={result.risk.level} score={result.risk.score} />
                <span className="text-sm text-brand-navy/60">
                  Predicted delay: <strong className="text-brand-navy">{result.risk.predictedDelayDays} days</strong>
                </span>
              </div>
              <ul className="mt-3 space-y-1">
                {result.risk.factors.slice(0, 3).map((f, i) => (
                  <li key={i} className="text-sm text-brand-navy/70">
                    • <strong>{f.label}</strong> — {f.detail}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
