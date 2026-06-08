// Thin fetch wrapper around the ATLAS backend API.
// In dev, Vite proxies /api and /uploads to the Express server on :4000.
// In production the same Express server serves this app, so /api is same-origin.
import { getCompanyId } from "./company.jsx";

const json = async (res) => {
  if (!res.ok) {
    let msg = `Request failed: ${res.status}`;
    try {
      const body = await res.json();
      if (body.error) msg = body.error;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  return res.json();
};

// inject the selected company on every request
const h = (extra = {}) => {
  const id = getCompanyId();
  return { ...(id ? { "x-company-id": id } : {}), ...extra };
};

export const api = {
  // companies
  getCompanies: () => fetch("/api/companies").then(json),
  createCompany: (data) =>
    fetch("/api/companies", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    }).then(json),

  // projects / buildings (company-scoped)
  getProjects: () => fetch("/api/projects", { headers: h() }).then(json),
  getProject: (id) => fetch(`/api/projects/${id}`, { headers: h() }).then(json),
  getSummary: () => fetch("/api/summary", { headers: h() }).then(json),
  getUpdates: () => fetch("/api/updates", { headers: h() }).then(json),
  createProject: (data) =>
    fetch("/api/projects", {
      method: "POST",
      headers: h({ "Content-Type": "application/json" }),
      body: JSON.stringify(data),
    }).then(json),
  updateProject: (id, data) =>
    fetch(`/api/projects/${id}`, {
      method: "PUT",
      headers: h({ "Content-Type": "application/json" }),
      body: JSON.stringify(data),
    }).then(json),
  deleteProject: (id) => fetch(`/api/projects/${id}`, { method: "DELETE", headers: h() }).then(json),
  submitUpdate: (formData) =>
    fetch("/api/updates", { method: "POST", headers: h(), body: formData }).then(json),
  chat: (message) =>
    fetch("/api/chat", {
      method: "POST",
      headers: h({ "Content-Type": "application/json" }),
      body: JSON.stringify({ message }),
    }).then(json),
};

// --- shared UI helpers -------------------------------------------------------
export const riskColor = (level) =>
  ({
    Green: { text: "text-risk-green", bg: "bg-risk-green", soft: "bg-emerald-50", ring: "ring-risk-green/30", hex: "#27AE60" },
    Yellow: { text: "text-yellow-600", bg: "bg-risk-yellow", soft: "bg-amber-50", ring: "ring-risk-yellow/40", hex: "#F1C40F" },
    Red: { text: "text-risk-red", bg: "bg-risk-red", soft: "bg-red-50", ring: "ring-risk-red/30", hex: "#E74C3C" },
  }[level] || { text: "text-gray-500", bg: "bg-gray-400", soft: "bg-gray-50", ring: "", hex: "#9CA3AF" });
