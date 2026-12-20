import type { Asset, DiagnosisCandidate, ExposureAssessment, HouseholdState, Report, SegmentState, WorkOrder } from "@/types";
import { ANALYSIS_WINDOW_HOURS, DEMO_NOW } from "@/data/himadri";
import { computeExposure } from "@/engine/exposure";

const AFFECTED = new Set(["no_water", "low_pressure", "visible_leak"]);

/** Latest verified state per household inside the analysis window (same window as the engine). */
export function deriveHouseholdStates(reports: Report[], householdIds: string[]): Record<string, HouseholdState> {
  const start = Date.parse(DEMO_NOW) - ANALYSIS_WINDOW_HOURS * 60 * 60 * 1000;
  const latest = new Map<string, Report>();
  reports
    .filter((r) => r.status === "verified" && Date.parse(r.submittedAt) >= start)
    .sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt))
    .forEach((r) => latest.set(r.householdId, r));

  const states: Record<string, HouseholdState> = {};
  for (const id of householdIds) {
    const r = latest.get(id);
    states[id] = !r ? "none" : AFFECTED.has(r.symptom) ? "affected" : "normal";
  }
  return states;
}

/** Segment colour state: confirmed > under investigation > suspected (top-ranked candidate). */
export function deriveSegmentStates(
  workOrders: WorkOrder[],
  candidates: DiagnosisCandidate[],
): Record<string, SegmentState> {
  const states: Record<string, SegmentState> = {};
  for (const c of candidates) states[c.segmentId] = "suspected";
  for (const w of workOrders) {
    if (w.status === "resolved" && w.faultConfirmed) states[w.pipelineId] = "confirmed";
    else if (w.status !== "resolved") states[w.pipelineId] = "investigating";
  }
  return states;
}

export function deriveExposure(assets: Asset[]): {
  classes: Record<string, ExposureAssessment["class"]>;
  assessments: Record<string, ExposureAssessment>;
} {
  const classes: Record<string, ExposureAssessment["class"]> = {};
  const assessments: Record<string, ExposureAssessment> = {};
  for (const a of assets) {
    if (a.type !== "pipeline") continue;
    const assessment = computeExposure(a);
    assessments[a.id] = assessment;
    classes[a.id] = assessment.class;
  }
  return { classes, assessments };
}
