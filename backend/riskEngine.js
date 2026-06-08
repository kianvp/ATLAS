/**
 * ATLAS Rule-Based AI Risk Engine
 * ---------------------------------
 * No real ML — a transparent, explainable rule system that scores construction
 * delay risk from project signals. Returns a score (0-100), a level
 * (Green / Yellow / Red), predicted delay in days, contributing factors and
 * recommended actions. The "explainability" is the whole point: a construction
 * manager should understand *why* a project is flagged.
 */

const KEYWORDS = {
  weather: ["rain", "storm", "flood", "monsoon", "weather", "cyclone", "heat"],
  material: ["material delay", "material shortage", "cement", "steel shortage", "supply", "delivery delay", "out of stock"],
  labour: ["labour", "labor", "worker shortage", "absent", "strike", "manpower"],
  equipment: ["crane", "machine", "equipment", "breakdown", "machinery"],
  approval: ["approval", "permit", "inspection", "clearance", "noc"],
};

function matchKeywords(issues, group) {
  const text = (issues || []).join(" ").toLowerCase();
  return KEYWORDS[group].some((kw) => text.includes(kw));
}

/**
 * Compute risk for a single project.
 * @param {object} p project record
 * @returns {object} risk analysis
 */
export function computeRisk(p) {
  const factors = [];
  let score = 0;

  // --- Progress vs planned ---------------------------------------------------
  const planned = typeof p.plannedProgress === "number" ? p.plannedProgress : 0;
  const actual = typeof p.progress === "number" ? p.progress : 0;
  const progressGap = planned - actual; // positive means behind schedule
  if (progressGap > 0) {
    const impact = Math.min(35, Math.round(progressGap * 1.2));
    score += impact;
    factors.push({
      key: "schedule",
      label: "Behind planned schedule",
      detail: `Actual progress (${actual}%) is ${progressGap}% below plan (${planned}%).`,
      impact,
      severity: progressGap > 15 ? "high" : "medium",
    });
  }

  // --- Workforce -------------------------------------------------------------
  const workers = p.workers ?? 0;
  const expected = p.expectedWorkers ?? 0;
  if (expected > 0 && workers < expected) {
    const shortfall = (expected - workers) / expected; // 0..1
    const impact = Math.min(25, Math.round(shortfall * 40));
    score += impact;
    factors.push({
      key: "labour",
      label: "Labour shortage",
      detail: `Only ${workers} of ${expected} expected workers on site (${Math.round(
        shortfall * 100
      )}% short).`,
      impact,
      severity: shortfall > 0.3 ? "high" : "medium",
    });
  }

  // --- Material status -------------------------------------------------------
  const matStatus = (p.materialsStatus || "").toLowerCase();
  if (matStatus.includes("delay") || matStatus.includes("short") || matStatus.includes("pending")) {
    const impact = 18;
    score += impact;
    factors.push({
      key: "material",
      label: "Material delay",
      detail: `Materials status reported as "${p.materialsStatus}".`,
      impact,
      severity: "high",
    });
  } else if (matStatus.includes("low")) {
    const impact = 8;
    score += impact;
    factors.push({
      key: "material",
      label: "Low material stock",
      detail: `Materials status reported as "${p.materialsStatus}".`,
      impact,
      severity: "medium",
    });
  }

  // --- Issue keyword scan ----------------------------------------------------
  if (matchKeywords(p.issues, "weather")) {
    const impact = 12;
    score += impact;
    factors.push({
      key: "weather",
      label: "Weather impact",
      detail: "Site reports mention rain / adverse weather affecting work.",
      impact,
      severity: "medium",
    });
  }
  if (matchKeywords(p.issues, "material") && !factors.find((f) => f.key === "material")) {
    const impact = 15;
    score += impact;
    factors.push({
      key: "material",
      label: "Material delay (reported)",
      detail: "Site reports mention material / supply delays.",
      impact,
      severity: "high",
    });
  }
  if (matchKeywords(p.issues, "labour") && !factors.find((f) => f.key === "labour")) {
    const impact = 10;
    score += impact;
    factors.push({
      key: "labour",
      label: "Labour issue (reported)",
      detail: "Site reports mention manpower / labour problems.",
      impact,
      severity: "medium",
    });
  }
  if (matchKeywords(p.issues, "equipment")) {
    const impact = 8;
    score += impact;
    factors.push({
      key: "equipment",
      label: "Equipment problem",
      detail: "Site reports mention equipment / machinery breakdown.",
      impact,
      severity: "medium",
    });
  }
  if (matchKeywords(p.issues, "approval")) {
    const impact = 9;
    score += impact;
    factors.push({
      key: "approval",
      label: "Pending approval / permit",
      detail: "Site reports mention permits, approvals or inspections pending.",
      impact,
      severity: "medium",
    });
  }

  // --- Clamp + classify ------------------------------------------------------
  score = Math.max(0, Math.min(100, Math.round(score)));

  let level = "Green";
  if (score >= 66) level = "Red";
  else if (score >= 33) level = "Yellow";

  // --- Predicted delay (simple, explainable formula) -------------------------
  // Base on schedule gap + risk pressure. Roughly: each risk point ~ 0.35 days.
  const floorsRemaining = Math.max(0, (p.totalFloors ?? 0) - (p.completedFloors ?? 0));
  const predictedDelayDays = Math.round(
    score * 0.35 + Math.max(0, progressGap) * 0.4 + floorsRemaining * 0.3
  );

  if (factors.length === 0) {
    factors.push({
      key: "ok",
      label: "On track",
      detail: "No significant risk signals detected. Project is performing to plan.",
      impact: 0,
      severity: "low",
    });
  }

  return {
    score,
    level,
    predictedDelayDays,
    progressGap,
    factors: factors.sort((a, b) => b.impact - a.impact),
    recommendations: recommend(factors, level),
  };
}

function recommend(factors, level) {
  const recs = [];
  const has = (k) => factors.some((f) => f.key === k);

  if (has("labour")) {
    recs.push({
      title: "Add workers",
      detail: "Deploy additional crew or authorise overtime to close the manpower gap.",
      icon: "users",
    });
  }
  if (has("material")) {
    recs.push({
      title: "Reorder materials",
      detail: "Expedite procurement and confirm delivery dates with suppliers.",
      icon: "package",
    });
  }
  if (has("weather")) {
    recs.push({
      title: "Plan weather buffer",
      detail: "Shift weather-sensitive activities and add contingency days to schedule.",
      icon: "cloud",
    });
  }
  if (has("equipment")) {
    recs.push({
      title: "Service / replace equipment",
      detail: "Arrange backup machinery and schedule preventive maintenance.",
      icon: "wrench",
    });
  }
  if (has("approval")) {
    recs.push({
      title: "Follow up on approvals",
      detail: "Escalate pending permits and inspections with the local authority.",
      icon: "file",
    });
  }
  if (has("schedule")) {
    recs.push({
      title: "Shift schedule",
      detail: "Re-sequence remaining tasks and fast-track the critical path.",
      icon: "calendar",
    });
  }

  if (recs.length === 0) {
    recs.push({
      title: "Maintain momentum",
      detail: "Project is healthy — keep current resourcing and monitor weekly.",
      icon: "check",
    });
  }
  return recs;
}

/** Generate a short natural-language explanation paragraph. */
export function explain(project, risk) {
  if (risk.level === "Green") {
    return `${project.name} is currently on track with a low risk score of ${risk.score}/100. Progress is close to plan and no major bottlenecks were detected.`;
  }
  const top = risk.factors.slice(0, 3).map((f) => f.label.toLowerCase());
  const reasonText =
    top.length === 1
      ? top[0]
      : `${top.slice(0, -1).join(", ")} and ${top[top.length - 1]}`;
  return `${project.name} carries a ${risk.level.toLowerCase()} risk score of ${
    risk.score
  }/100, mainly driven by ${reasonText}. At the current pace ATLAS predicts roughly ${
    risk.predictedDelayDays
  } day(s) of delay unless corrective action is taken.`;
}
