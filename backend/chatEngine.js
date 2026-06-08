/**
 * Sentinel — rule-based conversational engine for ATLAS.
 *
 * Unlike a single-intent matcher, Sentinel extracts *multiple parameters* from
 * one question (projects, risk levels, risk factors, a metric, a sort order and
 * a limit) and composes an answer. That means it can handle compound queries
 * like:
 *   "compare Tower A and Tower B"
 *   "which red projects have a labour shortage sorted by delay"
 *   "how many workers are on Tower C"
 *   "show me the 2 most delayed at-risk towers"
 *   "average progress across the portfolio"
 */
import { computeRisk } from "./riskEngine.js";

const FACTOR_WORDS = {
  labour: ["labour", "labor", "worker shortage", "manpower", "staff", "crew"],
  material: ["material", "cement", "steel", "supply", "delivery", "brick"],
  weather: ["weather", "rain", "storm", "monsoon", "flood"],
  equipment: ["equipment", "crane", "machine", "machinery", "breakdown"],
  approval: ["approval", "permit", "inspection", "noc", "clearance"],
  schedule: ["schedule", "behind", "slipping", "timeline", "plan"],
};

const LEVEL_WORDS = {
  Red: ["red", "critical", "severe", "high risk", "highest risk"],
  Yellow: ["yellow", "warning", "medium risk", "moderate"],
  Green: ["green", "on track", "healthy", "safe", "fine"],
};

const METRICS = {
  workers: ["worker", "labour", "labor", "manpower", "crew", "staff"],
  progress: ["progress", "complete", "completion", "% done", "percent"],
  delay: ["delay", "late", "behind"],
  floors: ["floor", "storey", "story", "level"],
  risk: ["risk", "score"],
};

const num = (n) => Math.round(n);

function detect(text, dict) {
  const t = text.toLowerCase();
  return Object.keys(dict).filter((key) => dict[key].some((w) => t.includes(w)));
}

function findProjects(projects, text) {
  const t = text.toLowerCase();
  const found = [];
  for (const p of projects) {
    const name = p.name.toLowerCase();
    if (t.includes(name)) {
      found.push(p);
      continue;
    }
    // "tower b" / "tower-b" / standalone trailing letter after "tower"
    const letter = name.split(" ").pop();
    const re = new RegExp(`\\btower[\\s-]*${letter}\\b`, "i");
    if (re.test(t)) found.push(p);
  }
  return [...new Set(found)];
}

function parseLimit(text) {
  const m = text.match(/\b(top|first|most|least)?\s*(\d{1,2})\b/);
  if (m && m[2]) return Math.max(1, Math.min(10, parseInt(m[2], 10)));
  if (/\bmost\b|\bhighest\b|\briskiest\b/.test(text)) return 1;
  return null;
}

function parseSort(text) {
  const t = text.toLowerCase();
  if (/least|lowest|safest|best|healthiest/.test(t)) return { key: "risk", dir: "asc" };
  if (/most delayed|longest delay|biggest delay|most delay/.test(t)) return { key: "delay", dir: "desc" };
  if (/lowest progress|least progress|furthest behind/.test(t)) return { key: "progress", dir: "asc" };
  if (/most progress|highest progress|furthest along/.test(t)) return { key: "progress", dir: "desc" };
  if (/most risky|riskiest|highest risk|most at risk/.test(t)) return { key: "risk", dir: "desc" };
  return null;
}

const SORTERS = {
  risk: (p) => p.risk.score,
  delay: (p) => p.risk.predictedDelayDays,
  progress: (p) => p.progress,
};

function fmtList(items) {
  return items
    .map(
      (p, i) =>
        `${i + 1}. **${p.name}** — risk ${p.risk.score}/100 (${p.risk.level}), ${p.progress}% done, ~${p.risk.predictedDelayDays}d delay`
    )
    .join("\n");
}

export function answer(question, projects) {
  const q = (question || "").trim();
  const lower = q.toLowerCase();
  const enriched = projects.map((p) => ({ ...p, risk: computeRisk(p) }));

  // ---- greetings / help -----------------------------------------------------
  if (/^(hi|hello|hey|yo|sup)\b/.test(lower) || lower === "help") {
    return {
      text:
        "👋 I'm **Sentinel**, your ATLAS risk assistant. I can combine several filters at once. Try:\n• \"Compare Tower A and Tower B\"\n• \"Which red projects have a labour shortage?\"\n• \"Show me the 2 most delayed towers\"\n• \"How many workers are on Tower C?\"\n• \"Average progress across the portfolio\"",
    };
  }

  // ---- extract every parameter ---------------------------------------------
  const named = findProjects(projects, lower).map((p) => ({ ...p, risk: computeRisk(p) }));
  const levels = detect(lower, LEVEL_WORDS);
  const factors = detect(lower, FACTOR_WORDS);
  const metrics = detect(lower, METRICS);
  const sort = parseSort(lower);
  const limit = parseLimit(lower);
  const wantsAtRisk = /\bat[-\s]?risk\b/.test(lower);
  const wantsCompare = /\bcompare\b|\bvs\b|\bversus\b|\bdifference\b/.test(lower) || named.length >= 2;
  const wantsWhy = /\bwhy\b|\breason|\bcause|\bdriv|delayed\b/.test(lower);
  const wantsAction = /\bwhat should|how (do|to)|fix|recommend|action|improve|reduce|do about\b/.test(lower);

  // ========================================================================
  // 1) COMPARE two or more named projects
  // ========================================================================
  if (wantsCompare && named.length >= 2) {
    const rows = named
      .map(
        (p) =>
          `**${p.name}**\n  • Risk: ${p.risk.score}/100 (${p.risk.level})\n  • Progress: ${p.progress}% (plan ${p.plannedProgress}%)\n  • Workers: ${p.workers}/${p.expectedWorkers}\n  • Predicted delay: ${p.risk.predictedDelayDays}d`
      )
      .join("\n\n");
    const worst = [...named].sort((a, b) => b.risk.score - a.risk.score)[0];
    return {
      text: `Here's the side-by-side:\n\n${rows}\n\n➡️ **${worst.name}** is the higher-risk of these and should get attention first.`,
      projectId: worst.id,
    };
  }

  // ========================================================================
  // 2) SINGLE named project — metric / why / action / status
  // ========================================================================
  if (named.length === 1) {
    const p = named[0];
    const r = p.risk;

    if (wantsAction) {
      const recs = r.recommendations.map((x) => `• **${x.title}** — ${x.detail}`).join("\n");
      return { text: `Recommended actions for **${p.name}** (risk ${r.score}/100):\n${recs}`, projectId: p.id };
    }
    if (wantsWhy) {
      const reasons = r.factors.filter((f) => f.impact > 0).slice(0, 4).map((f) => `• ${f.label} — ${f.detail}`).join("\n");
      return {
        text: `**${p.name}** has a ${r.level} risk score of ${r.score}/100 (~${r.predictedDelayDays}d delay).\n\nMain drivers:\n${reasons || "No significant risk drivers — this project is on track."}`,
        projectId: p.id,
      };
    }
    // specific metric about this project
    if (metrics.includes("workers"))
      return { text: `**${p.name}** has **${p.workers} of ${p.expectedWorkers}** expected workers on site${p.workers < p.expectedWorkers ? ` — a shortfall of ${p.expectedWorkers - p.workers}.` : "."}`, projectId: p.id };
    if (metrics.includes("progress"))
      return { text: `**${p.name}** is **${p.progress}%** complete (planned ${p.plannedProgress}%, ${p.completedFloors}/${p.totalFloors} floors).`, projectId: p.id };
    if (metrics.includes("delay"))
      return { text: `**${p.name}** has a predicted delay of **${r.predictedDelayDays} days** and is ${Math.max(0, r.progressGap)}% behind plan.`, projectId: p.id };
    if (metrics.includes("floors"))
      return { text: `**${p.name}**: ${p.completedFloors} of ${p.totalFloors} floors done (${p.totalFloors - p.completedFloors} remaining).`, projectId: p.id };
    if (metrics.includes("risk"))
      return { text: `**${p.name}** has a risk score of **${r.score}/100 (${r.level})**.`, projectId: p.id };

    // default status card
    return {
      text: `**${p.name}** — ${p.progress}% complete (${p.completedFloors}/${p.totalFloors} floors). Risk ${r.score}/100 (${r.level}), ~${r.predictedDelayDays}d delay. Workers: ${p.workers}/${p.expectedWorkers}. Materials: ${p.materialsStatus}.`,
      projectId: p.id,
    };
  }

  // ========================================================================
  // 3) PORTFOLIO METRICS (aggregate questions)
  // ========================================================================
  if (/\b(total|sum|how many|count|average|avg|overall|across)\b/.test(lower) && !sort && levels.length === 0 && factors.length === 0) {
    const total = enriched.length;
    if (metrics.includes("workers")) {
      const onSite = enriched.reduce((s, p) => s + p.workers, 0);
      const exp = enriched.reduce((s, p) => s + p.expectedWorkers, 0);
      return { text: `Across all ${total} projects there are **${onSite} workers** on site out of **${exp} expected** (${exp - onSite} short).` };
    }
    if (metrics.includes("progress")) {
      const avg = num(enriched.reduce((s, p) => s + p.progress, 0) / total);
      return { text: `Average completion across the portfolio is **${avg}%**.` };
    }
    if (metrics.includes("delay")) {
      const totalDelay = enriched.reduce((s, p) => s + p.risk.predictedDelayDays, 0);
      return { text: `Total predicted delay across all projects is **${totalDelay} days**.` };
    }
    if (metrics.includes("floors")) {
      const done = enriched.reduce((s, p) => s + p.completedFloors, 0);
      const all = enriched.reduce((s, p) => s + p.totalFloors, 0);
      return { text: `**${done} of ${all}** floors are complete across the portfolio (${all - done} to go).` };
    }
    // generic count / overview
    const atRisk = enriched.filter((p) => p.risk.level !== "Green").length;
    const avgRisk = num(enriched.reduce((s, p) => s + p.risk.score, 0) / total);
    return { text: `Portfolio: **${total} projects**, **${atRisk} at risk**, average risk **${avgRisk}/100**.` };
  }

  // ========================================================================
  // 4) FILTERED LIST — combine level + factor + at-risk + sort + limit
  // ========================================================================
  if (levels.length || factors.length || wantsAtRisk || sort || /\bproject|tower|which|show|list|any\b/.test(lower)) {
    let pool = [...enriched];
    const applied = [];

    if (wantsAtRisk) {
      pool = pool.filter((p) => p.risk.level !== "Green");
      applied.push("at-risk");
    }
    if (levels.length) {
      pool = pool.filter((p) => levels.includes(p.risk.level));
      applied.push(levels.join("/") + " risk");
    }
    if (factors.length) {
      pool = pool.filter((p) => p.risk.factors.some((f) => factors.includes(f.key)));
      applied.push("with " + factors.join(" & "));
    }

    if (sort) {
      pool.sort((a, b) => (sort.dir === "asc" ? SORTERS[sort.key](a) - SORTERS[sort.key](b) : SORTERS[sort.key](b) - SORTERS[sort.key](a)));
    } else {
      pool.sort((a, b) => b.risk.score - a.risk.score);
    }

    const sliced = limit ? pool.slice(0, limit) : pool;

    if (sliced.length === 0) {
      return { text: `No projects match ${applied.length ? applied.join(", ") : "that"}. 🎉 Could be good news!` };
    }

    const filterText = applied.length ? ` (${applied.join(", ")})` : "";
    const head =
      sliced.length === 1
        ? `1 project matches${filterText}:`
        : `${sliced.length} projects${filterText}${sort ? `, sorted by ${sort.key}` : ", by risk"}:`;
    return {
      text: `${head}\n${fmtList(sliced)}`,
      projectId: sliced.length === 1 ? sliced[0].id : undefined,
    };
  }

  // ========================================================================
  // 5) GLOBAL action advice (no project named)
  // ========================================================================
  if (wantsAction) {
    const atRisk = enriched.filter((p) => p.risk.level !== "Green").sort((a, b) => b.risk.score - a.risk.score);
    if (!atRisk.length) return { text: "Good news — no projects are currently at risk. Maintain resourcing and keep monitoring weekly." };
    const lines = atRisk.slice(0, 3).map((p) => `• **${p.name}**: ${p.risk.recommendations[0].title} — ${p.risk.recommendations[0].detail}`).join("\n");
    return { text: `To cut overall delay risk, focus here first:\n${lines}` };
  }

  // ---- fallback -------------------------------------------------------------
  return {
    text:
      "I can mix several filters in one go. Try:\n• \"Compare Tower A and Tower B\"\n• \"Which red projects have a material delay?\"\n• \"Top 2 most delayed at-risk towers\"\n• \"How many workers on Tower C?\"\n• \"Average progress across the portfolio\"",
  };
}
