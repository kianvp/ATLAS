# ATLAS — AI Construction Delay & Risk Intelligence System

A professional, SaaS-style dashboard for construction managers to **track project
progress, predict delays with rule-based AI, upload site updates, analyse risk, and
visualize building progress in 3D**.

Built for internal construction management (think *Alekhya Homes*) — not customers.

![stack](https://img.shields.io/badge/React-18-149ECA) ![stack](https://img.shields.io/badge/Express-4-444) ![stack](https://img.shields.io/badge/Three.js-3D-orange) ![stack](https://img.shields.io/badge/TailwindCSS-3-38BDF8)

---

## ✨ Features

| Area | What it does |
|------|--------------|
| **Dashboard** | All projects as cards with animated progress bars, risk indicators (🟢🟡🔴), estimated delay days, and live summary widgets (total / at-risk / avg risk / total delay). Auto re-syncs every 25s. |
| **Project Detail** | Progress-vs-planned timeline chart, animated risk-score gauge (0–100), AI "why is it delayed?" explanation, ranked risk factors, and recommended actions. Export a **PDF report**. |
| **Site Update Upload** | Form for site engineers: workers present, work done, materials, issues, and **photo uploads**. Instantly re-scores risk. |
| **AI Risk Engine** | Transparent, explainable rule-based scoring (no ML needed): workforce gaps, material delays, weather keywords, schedule slippage → score, level & predicted delay days. |
| **3D Visualization** | Three.js stacked-building model — green = done, orange = in-progress (pulsing), gray = not started. Drag to orbit, scroll to zoom. Toggle on/off. |
| **AI Copilot Chat** | Slide-out copilot answering "Which project is most risky?", "Why is Tower B delayed?", "What should I do?" — grounded in live data. |

**Bonus:** animated progress bars & count-ups, risk colour transitions, refresh simulation, skeleton loading states, PDF export.

---

## 🧱 Tech Stack

- **Frontend:** React 18 + Vite, Tailwind CSS, React Router, Recharts (charts), Three.js (3D), jsPDF (reports)
- **Backend:** Node.js + Express, Multer (uploads)
- **Database:** simple JSON file (`backend/db.json`)

---

## 🚀 Run Locally

You need **Node.js 18+**. Open **two terminals**.

### 1) Backend (API on http://localhost:4000)

```bash
cd backend
npm install
npm start
```

### 2) Frontend (app on http://localhost:5173)

```bash
cd frontend
npm install
npm run dev
```

Then open **http://localhost:5173**. The Vite dev server proxies `/api` and
`/uploads` to the backend automatically — no extra config needed.

On first load you'll **create your construction company**, then add your own
buildings (there is no preset data — every company starts empty).

> Windows PowerShell tip: run each block in its own terminal tab. Commands are the same.

### Run as ONE service (production preview)

The Express server can serve the built frontend itself, so the whole app runs
on a single port — this is exactly how it runs in the cloud:

```bash
npm run build     # builds the frontend + installs deps (run from repo root)
npm start         # serves API + app on http://localhost:4000
```

---

## ☁️ Deploy to the cloud (so site tablets can use it)

`localhost` only works on the machine running it. To reach ATLAS from tablets on
site, host it online. It's packaged as **one web service** (Express serves both
the API and the React app), which makes deployment simple.

### Render (recommended, has a free tier)

1. Push this folder to a **GitHub** repo.
2. On [render.com](https://render.com) → **New + → Blueprint**, pick the repo.
   Render reads [`render.yaml`](render.yaml) and configures everything:
   - **Build:** `npm run build`  ·  **Start:** `npm start`
3. Wait for the build, then open the `https://atlas-xxxx.onrender.com` URL on any
   tablet, phone or laptop — **anywhere, any network**.

> 💡 **Add to Home Screen** on a tablet (Safari/Chrome share menu) to launch it
> like a native app.

#### ⚠️ Two things to know
- **Data persistence:** the free plan has an *ephemeral* disk, so the buildings
  you add are wiped on each redeploy / cold-start. For durable data, switch to a
  paid instance + a **Render Disk** (uncomment the `disk:` block in `render.yaml`
  and point `DATA_DIR` at its mount path), or move storage to a hosted database.
- **Network needed:** it's a live web app, so tablets need internet (Wi-Fi or
  mobile data) to load it. There's no offline mode yet.

Any host that runs Node works the same way (Railway, Fly.io, a VPS): build command
`npm run build`, start command `npm start`, and set `DATA_DIR` to a writable path.

---

## 📊 Data Model

```jsonc
Project {
  id, name, location,
  totalFloors, completedFloors,
  workers, expectedWorkers,
  progress, plannedProgress,
  materialsStatus, issues[],
  startDate, targetDate,
  timeline: [{ month, planned, actual }]
}
```

The risk engine derives at runtime: `risk.score (0–100)`, `risk.level
(Green/Yellow/Red)`, `risk.predictedDelayDays`, `risk.factors[]`, and
`risk.recommendations[]`.

---

## 🧠 How the AI Risk Engine Works

It's a fully transparent rule system (`backend/riskEngine.js`):

- **Behind schedule** → `+ (plannedProgress − progress) × 1.2` (max 35)
- **Labour shortage** → scaled by `(expected − present) / expected` (max 25)
- **Material delay/shortage/pending** → +18 (or +8 if just "low")
- **Issue keywords** → weather (+12), material (+15), labour (+10), equipment (+8), approval (+9)

Score is clamped 0–100 and classified: `≥66 Red`, `≥33 Yellow`, else `Green`.
Predicted delay ≈ `score × 0.35 + scheduleGap × 0.4 + floorsRemaining × 0.3`.

Every factor carries a human-readable explanation, so managers always see *why*.

---

## 📁 Project Structure

```
ATLAS/
├─ backend/
│  ├─ server.js        # Express API
│  ├─ riskEngine.js    # rule-based AI scoring + explanations
│  ├─ chatEngine.js    # rule-based copilot
│  ├─ db.json          # seed projects + site updates
│  └─ uploads/         # uploaded site photos (auto-created)
└─ frontend/
   ├─ src/
   │  ├─ pages/        # Dashboard, ProjectDetail, SiteUpdate
   │  ├─ components/   # Sidebar, ChatPanel, Building3D, cards, charts…
   │  ├─ api.js        # API client
   │  └─ App.jsx
   └─ vite.config.js   # /api + /uploads proxy → :4000
```

---

## 🎨 Design

- **Primary:** deep orange `#E67E22`, dark navy `#1C1F2A`
- **Secondary:** light gray `#F4F6F8`
- **Accents:** green (success) / red (risk) / yellow (warning)
- Apple-clean, card-based UI with soft shadows, rounded corners, and a fixed sidebar.

Enjoy the demo! 🏗️
