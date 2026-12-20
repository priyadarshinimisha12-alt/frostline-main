import type {
  Asset,
  DiagnosisCandidate,
  DiagnosisResult,
  EvidenceStrength,
  Report,
  Symptom,
} from "@/types";
import { computeExposure } from "./exposure";

/**
 * FROSTLINE fault-localisation engine.
 *
 * Input:  topology (pipelines + household service connections) and verified
 *         household reports inside an analysis window.
 * Output: ranked probable pipeline segments with transparent evidence.
 *
 * The engine ranks where evidence is consistent with a fault. It never detects
 * frozen pipes and never reports a probability. Its explanations are generated
 * only from the metrics computed here.
 */

export const ENGINE_NAME = "FROSTLINE fault-localisation engine";
export const ENGINE_VERSION = "1.0.0";
const MIN_AFFECTED_HOUSEHOLDS = 2;
const AFFECTED: Symptom[] = ["no_water", "low_pressure", "visible_leak"];

export interface DiagnosisRequest {
  assets: Asset[];
  reports: Report[];
  window: { from: string; to: string };
  scenarioId?: string | null;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Maps every pipeline to the households that lie downstream of it. */
export function buildDownstreamIndex(assets: Asset[]): Map<string, string[]> {
  const outgoing = new Map<string, Asset[]>();
  const householdsAt = new Map<string, string[]>();

  for (const asset of assets) {
    if (asset.type === "pipeline" && asset.from) {
      const list = outgoing.get(asset.from) ?? [];
      list.push(asset);
      outgoing.set(asset.from, list);
    }
    if (asset.type === "household" && asset.connections[0]) {
      const node = asset.connections[0];
      const list = householdsAt.get(node) ?? [];
      list.push(asset.id);
      householdsAt.set(node, list);
    }
  }

  const index = new Map<string, string[]>();
  for (const pipe of assets) {
    if (pipe.type !== "pipeline" || !pipe.to) continue;
    const visited = new Set<string>();
    const households = new Set<string>();
    const queue = [pipe.to];
    while (queue.length) {
      const node = queue.pop() as string;
      if (visited.has(node)) continue;
      visited.add(node);
      for (const hh of householdsAt.get(node) ?? []) households.add(hh);
      for (const next of outgoing.get(node) ?? []) queue.push(next.to as string);
    }
    index.set(pipe.id, [...households].sort());
  }
  return index;
}

/** Latest verified report per household inside the window. */
function latestVerifiedByHousehold(reports: Report[], from: number, to: number) {
  const verified = reports
    .filter((r) => r.status === "verified")
    .filter((r) => {
      const t = Date.parse(r.submittedAt);
      return t >= from && t <= to;
    })
    .sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt));
  const latest = new Map<string, Report>();
  for (const report of verified) latest.set(report.householdId, report);
  return { verified, latest };
}

function evidenceFor(cov: number, conflict: number, spec: number, affectedCount: number): EvidenceStrength {
  if (cov >= 0.75 && conflict === 0 && spec >= 0.5 && affectedCount >= 2) return "high";
  if (cov >= 0.5 && conflict <= 0.25 && spec >= 0.25) return "medium";
  return "low";
}

function recommendationFor(id: string, from: string, to: string, evidence: EvidenceStrength) {
  if (evidence === "high") {
    return `Dispatch a field team to inspect ${id} between ${from} and ${to}. Confirm pipe condition on site before deciding on any repair.`;
  }
  if (evidence === "medium") {
    return `Inspect ${id} and the nearest valve on site. Collect further verified reports from downstream households before isolating supply.`;
  }
  return `Do not treat this as a located fault. Collect more verified reports and inspect the nearest branch valve first.`;
}

export function runDiagnosis(request: DiagnosisRequest): DiagnosisResult {
  const { assets, reports, window } = request;
  const from = Date.parse(window.from);
  const to = Date.parse(window.to);
  const { verified, latest } = latestVerifiedByHousehold(reports, from, to);

  const affected = [...latest.values()].filter((r) => AFFECTED.includes(r.symptom)).map((r) => r.householdId).sort();
  const normal = [...latest.values()].filter((r) => r.symptom === "normal_flow").map((r) => r.householdId).sort();
  const affectedSet = new Set(affected);
  const normalSet = new Set(normal);
  const totalHouseholds = assets.filter((a) => a.type === "household").length;
  const normalFlowReports = verified.filter((r) => r.symptom === "normal_flow").length;

  const summary = {
    totalHouseholds,
    affectedHouseholds: affected.length,
    verifiedReports: verified.length,
    normalFlowReports,
  };
  const base = {
    engine: { name: ENGINE_NAME, version: ENGINE_VERSION, mode: "demonstration" as const },
    generatedAt: new Date().toISOString(),
    window: { from: window.from, to: window.to },
    summary,
  };

  if (affected.length === 0) {
    return {
      ...base,
      status: "no_fault_indicated",
      message:
        "No verified report of supply loss falls within the analysis window. Reports are consistent with normal operation, so no fault is indicated.",
      candidates: [],
    };
  }

  if (affected.length < MIN_AFFECTED_HOUSEHOLDS) {
    return {
      ...base,
      status: "insufficient_evidence",
      message:
        "Only one household has reported a supply problem in the analysis window. FROSTLINE needs at least two verified affected households before ranking pipeline segments.",
      candidates: [],
    };
  }

  const downstream = buildDownstreamIndex(assets);
  const pipelines = assets.filter((a) => a.type === "pipeline");
  const groupKey = (hhs: string[]) => hhs.join("|");
  const groups = new Map<string, string[]>();
  for (const p of pipelines) {
    const key = groupKey(downstream.get(p.id) ?? []);
    groups.set(key, [...(groups.get(key) ?? []), p.id]);
  }

  const scored = pipelines
    .map((pipe) => {
      const down = downstream.get(pipe.id) ?? [];
      const aff = down.filter((h) => affectedSet.has(h));
      if (aff.length === 0) return null;
      const norm = down.filter((h) => normalSet.has(h));
      const unk = down.filter((h) => !affectedSet.has(h) && !normalSet.has(h));
      const cov = aff.length / affected.length;
      const conflict = norm.length / (aff.length + norm.length);
      const spec = aff.length / down.length;
      const score = Math.round((0.5 * cov + 0.3 * spec + 0.2 * (1 - conflict)) * 1000) / 1000;
      const evidence = evidenceFor(cov, conflict, spec, affected.length);
      const equivalent = (groups.get(groupKey(down)) ?? []).filter((id) => id !== pipe.id);
      const exposure = computeExposure(pipe);
      return { pipe, down, aff, norm, unk, cov, conflict, spec, score, evidence, equivalent, exposure };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.score - a.score || b.exposure.index - a.exposure.index || a.pipe.id.localeCompare(b.pipe.id))
    .slice(0, 3);

  if (scored.length === 0) {
    return {
      ...base,
      status: "insufficient_evidence",
      message: "No pipeline segment is supported by the verified reports in this window.",
      candidates: [],
    };
  }

  const candidates: DiagnosisCandidate[] = scored.map((c, i) => {
    const { pipe } = c;
    const reasons: string[] = [];
    reasons.push(
      `${plural(c.aff.length, "household")} of the ${c.down.length} downstream of ${pipe.id} reported a supply problem (${c.aff.join(", ")}).`,
    );
    if (c.cov >= 1) {
      reasons.push(`It covers every affected household in this analysis window.`);
    } else {
      reasons.push(
        `It covers ${c.aff.length} of ${affected.length} affected households. The remaining affected households lie outside its downstream area.`,
      );
    }
    if (c.norm.length > 0) {
      reasons.push(
        `${plural(c.norm.length, "downstream household")} reported normal flow (${c.norm.join(", ")}). This weakens the candidate.`,
      );
    } else {
      reasons.push("No downstream household reported normal flow.");
    }
    if (c.unk.length > 0 && c.spec < 0.5) {
      reasons.push(
        `${plural(c.unk.length, "downstream household")} have no verified report, so only part of this area has been tested.`,
      );
    }
    if (c.equivalent.length > 0) {
      reasons.push(
        `Reports cannot separate this segment from ${c.equivalent.join(", ")}, because they serve exactly the same households. Recorded exposure is used to order them.`,
      );
    }
    reasons.push(
      `Recorded exposure index ${c.exposure.index} of 100 (${c.exposure.class}). Exposure is shown for inspection planning and does not change the ranking.`,
    );

    return {
      rank: i + 1,
      segmentId: pipe.id,
      from: pipe.from ?? "",
      to: pipe.to ?? "",
      branch: pipe.branch,
      score: c.score,
      evidence: c.evidence,
      downstreamCount: c.down.length,
      affectedDownstream: c.aff,
      normalDownstream: c.norm,
      unknownDownstream: c.unk,
      exposure: c.exposure,
      reasons,
      recommendation: recommendationFor(pipe.id, pipe.from ?? "", pipe.to ?? "", c.evidence),
      equivalentSegments: c.equivalent,
    };
  });

  const top = candidates[0];
  const message =
    top.evidence === "low"
      ? "The reports do not localise to a single segment with confidence. The ranking shows the best-supported candidates. Treat them as areas to inspect, not confirmed faults."
      : "Probable fault locations are ranked below. Scores order candidates relative to each other; they are not probabilities. Every candidate requires field inspection.";

  return { ...base, status: "ranked", message, candidates };
}
