/**
 * ATLAS – AI Construction Delay & Risk Intelligence System
 * Single-service Express app: JSON-file API + serves the built React frontend.
 *
 * Multi-company: every building belongs to a company. The frontend sends the
 * selected company via the `x-company-id` header (or `?companyId=`), and all
 * reads/writes are scoped to it. There is NO seed data — each company adds its
 * own buildings.
 *
 * Storage lives under DATA_DIR (default ./data) so it can point at a Render
 * persistent disk in production.
 */
import express from "express";
import cors from "cors";
import multer from "multer";
import { nanoid } from "nanoid";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

import { computeRisk, explain } from "./riskEngine.js";
import { answer } from "./chatEngine.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || join(__dirname, "data");
const DB_PATH = join(DATA_DIR, "db.json");
const UPLOAD_DIR = join(DATA_DIR, "uploads");
const FRONTEND_DIST = join(__dirname, "..", "frontend", "dist");

// ensure storage exists + seed an EMPTY database on first boot
if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
if (!existsSync(UPLOAD_DIR)) mkdirSync(UPLOAD_DIR, { recursive: true });
if (!existsSync(DB_PATH)) {
  writeFileSync(DB_PATH, JSON.stringify({ companies: [], projects: [], siteUpdates: [] }, null, 2));
}

// --- tiny JSON "database" ----------------------------------------------------
function readDB() {
  const db = JSON.parse(readFileSync(DB_PATH, "utf-8"));
  db.companies ||= [];
  db.projects ||= [];
  db.siteUpdates ||= [];
  return db;
}
function writeDB(db) {
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

// --- file uploads ------------------------------------------------------------
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, "_");
    cb(null, `${Date.now()}-${nanoid(6)}-${safe}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 8 * 1024 * 1024 } });

// --- app ---------------------------------------------------------------------
const app = express();
app.use(cors());
app.use(express.json());
app.use("/uploads", express.static(UPLOAD_DIR));

const withRisk = (p) => {
  const risk = computeRisk(p);
  return { ...p, risk, explanation: explain(p, risk) };
};

// company id from header or query — middleware sets req.companyId
app.use("/api", (req, _res, next) => {
  req.companyId = req.get("x-company-id") || req.query.companyId || null;
  next();
});

// ============================ COMPANIES ====================================
app.get("/api/health", (_req, res) => res.json({ status: "ok", service: "ATLAS API" }));

// list companies (with building counts) — used by the company picker
app.get("/api/companies", (_req, res) => {
  const db = readDB();
  const list = db.companies
    .map((c) => ({ ...c, buildings: db.projects.filter((p) => p.companyId === c.id).length }))
    .sort((a, b) => a.name.localeCompare(b.name));
  res.json(list);
});

// create a company
app.post("/api/companies", (req, res) => {
  const name = (req.body.name || "").trim();
  if (!name) return res.status(400).json({ error: "Company name is required" });
  const db = readDB();
  const existing = db.companies.find((c) => c.name.toLowerCase() === name.toLowerCase());
  if (existing) return res.status(200).json(existing); // idempotent — return existing
  const company = {
    id: `co-${nanoid(7)}`,
    name,
    location: (req.body.location || "").trim(),
    createdAt: new Date().toISOString(),
  };
  db.companies.push(company);
  writeDB(db);
  res.status(201).json(company);
});

// ============================ PROJECTS =====================================
const requireCompany = (req, res) => {
  if (!req.companyId) {
    res.status(400).json({ error: "No company selected" });
    return false;
  }
  return true;
};

// All buildings for the active company (with computed risk)
app.get("/api/projects", (req, res) => {
  if (!requireCompany(req, res)) return;
  const db = readDB();
  res.json(db.projects.filter((p) => p.companyId === req.companyId).map(withRisk));
});

// Portfolio summary for the active company
app.get("/api/summary", (req, res) => {
  if (!requireCompany(req, res)) return;
  const db = readDB();
  const enriched = db.projects.filter((p) => p.companyId === req.companyId).map(withRisk);
  const total = enriched.length;
  const atRisk = enriched.filter((p) => p.risk.level !== "Green").length;
  const red = enriched.filter((p) => p.risk.level === "Red").length;
  const avgRisk = total ? Math.round(enriched.reduce((s, p) => s + p.risk.score, 0) / total) : 0;
  const avgProgress = total ? Math.round(enriched.reduce((s, p) => s + (p.progress || 0), 0) / total) : 0;
  const totalDelay = enriched.reduce((s, p) => s + p.risk.predictedDelayDays, 0);
  res.json({ total, atRisk, red, avgRisk, avgProgress, totalDelay });
});

// Single building (scoped to company)
app.get("/api/projects/:id", (req, res) => {
  const db = readDB();
  const project = db.projects.find((p) => p.id === req.params.id);
  if (!project) return res.status(404).json({ error: "Project not found" });
  if (req.companyId && project.companyId !== req.companyId)
    return res.status(403).json({ error: "Building belongs to another company" });
  const updates = db.siteUpdates
    .filter((u) => u.projectId === project.id)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ ...withRisk(project), updates });
});

// --- helpers to normalise project input -------------------------------------
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"];

function buildProject(input, existing = {}, companyId) {
  const totalFloors = Math.max(1, Number(input.totalFloors ?? existing.totalFloors ?? 10));
  const completedFloors = Math.min(
    totalFloors,
    Math.max(0, Number(input.completedFloors ?? existing.completedFloors ?? 0))
  );
  const progress =
    input.progress != null
      ? Math.max(0, Math.min(100, Number(input.progress)))
      : Math.round((completedFloors / totalFloors) * 100);
  const plannedProgress =
    input.plannedProgress != null
      ? Math.max(0, Math.min(100, Number(input.plannedProgress)))
      : existing.plannedProgress ?? Math.min(100, progress + 8);

  const issues = Array.isArray(input.issues)
    ? input.issues
    : typeof input.issues === "string"
    ? input.issues.split(/[\n,]/).map((s) => s.trim()).filter(Boolean)
    : existing.issues ?? [];

  const timeline =
    existing.timeline && input.progress == null && input.completedFloors == null
      ? existing.timeline
      : MONTHS.map((m, i) => {
          const t = (i + 1) / MONTHS.length;
          return { month: m, planned: Math.round(plannedProgress * t), actual: Math.round(progress * t) };
        });

  return {
    id: existing.id || `bld-${nanoid(6)}`,
    companyId: existing.companyId || companyId,
    name: input.name ?? existing.name ?? "Untitled Building",
    location: input.location ?? existing.location ?? "—",
    totalFloors,
    completedFloors,
    workers: Number(input.workers ?? existing.workers ?? 0),
    expectedWorkers: Number(input.expectedWorkers ?? existing.expectedWorkers ?? 0),
    progress,
    plannedProgress,
    materialsStatus: input.materialsStatus ?? existing.materialsStatus ?? "Adequate",
    issues,
    startDate: input.startDate ?? existing.startDate ?? new Date().toISOString().slice(0, 10),
    targetDate: input.targetDate ?? existing.targetDate ?? "",
    timeline,
  };
}

// Create a building for the active company
app.post("/api/projects", (req, res) => {
  if (!requireCompany(req, res)) return;
  if (!req.body.name || !req.body.name.trim())
    return res.status(400).json({ error: "Building name is required" });
  const db = readDB();
  const project = buildProject(req.body, {}, req.companyId);
  db.projects.push(project);
  writeDB(db);
  res.status(201).json(withRisk(project));
});

// Update a building
app.put("/api/projects/:id", (req, res) => {
  const db = readDB();
  const idx = db.projects.findIndex((p) => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: "Project not found" });
  if (req.companyId && db.projects[idx].companyId !== req.companyId)
    return res.status(403).json({ error: "Building belongs to another company" });
  const updated = buildProject(req.body, db.projects[idx]);
  db.projects[idx] = updated;
  writeDB(db);
  res.json(withRisk(updated));
});

// Delete a building
app.delete("/api/projects/:id", (req, res) => {
  const db = readDB();
  const target = db.projects.find((p) => p.id === req.params.id);
  if (!target) return res.status(404).json({ error: "Project not found" });
  if (req.companyId && target.companyId !== req.companyId)
    return res.status(403).json({ error: "Building belongs to another company" });
  db.projects = db.projects.filter((p) => p.id !== req.params.id);
  db.siteUpdates = db.siteUpdates.filter((u) => u.projectId !== req.params.id);
  writeDB(db);
  res.json({ ok: true, id: req.params.id });
});

// ============================ SITE UPDATES =================================
app.post("/api/updates", upload.array("photos", 6), (req, res) => {
  const db = readDB();
  const { projectName, projectId, workers, workCompleted, materialsUsed, issues } = req.body;

  let project =
    db.projects.find((p) => p.id === projectId) ||
    db.projects.find(
      (p) =>
        p.name.toLowerCase() === (projectName || "").toLowerCase() &&
        (!req.companyId || p.companyId === req.companyId)
    );

  const photos = (req.files || []).map((f) => `/uploads/${f.filename}`);
  const issueList = (issues || "").split(/[\n,]/).map((s) => s.trim()).filter(Boolean);

  const update = {
    id: nanoid(10),
    companyId: project ? project.companyId : req.companyId,
    projectId: project ? project.id : null,
    projectName: project ? project.name : projectName || "Unknown",
    workers: Number(workers) || 0,
    workCompleted: workCompleted || "",
    materialsUsed: materialsUsed || "",
    issues: issueList,
    photos,
    createdAt: new Date().toISOString(),
  };
  db.siteUpdates.push(update);

  if (project) {
    if (workers) project.workers = Number(workers);
    if (issueList.length) project.issues = [...new Set([...(project.issues || []), ...issueList])];
    if (materialsUsed && /delay|short|pending/i.test(materialsUsed)) project.materialsStatus = materialsUsed;
  }
  writeDB(db);

  res.status(201).json({ update, risk: project ? computeRisk(project) : null });
});

app.get("/api/updates", (req, res) => {
  const db = readDB();
  const updates = db.siteUpdates
    .filter((u) => !req.companyId || u.companyId === req.companyId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(updates);
});

// ============================ SENTINEL CHAT ===============================
app.post("/api/chat", (req, res) => {
  if (!requireCompany(req, res)) return;
  const db = readDB();
  const projects = db.projects.filter((p) => p.companyId === req.companyId);
  res.json(answer(req.body.message, projects));
});

// ============================ FRONTEND (production) =======================
// In production we serve the built SPA from the same origin, so the frontend's
// relative `/api` calls just work — no CORS, no separate host.
if (existsSync(FRONTEND_DIST)) {
  app.use(express.static(FRONTEND_DIST));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) return next();
    res.sendFile(join(FRONTEND_DIST, "index.html"));
  });
}

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`\n  ATLAS running → http://localhost:${PORT}`);
  console.log(`  Data dir: ${DATA_DIR}`);
  console.log(`  Frontend: ${existsSync(FRONTEND_DIST) ? "served from /frontend/dist" : "dev mode (run Vite separately)"}\n`);
});
