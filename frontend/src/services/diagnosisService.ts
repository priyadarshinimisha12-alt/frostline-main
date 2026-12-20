import type { Asset, DiagnosisResult, Report } from "@/types";
import { runDiagnosis } from "@/engine/faultLocalisation";
import { ANALYSIS_WINDOW_HOURS, DEMO_NOW } from "@/data/himadri";
import { api } from "./api";

/**
 * Where the result came from. The UI must show this so demonstration output is
 * never presented as a live infrastructure measurement.
 *  - "live": computed by the production analysis service (Python engine on AWS Lambda).
 *  - "server-demonstration": computed by the FROSTLINE demonstration engine on the server route.
 *  - "browser-demonstration": the API was unreachable, so the same engine ran in the browser.
 */
export type AnalysisSource = "live" | "server-demonstration" | "browser-demonstration";

export interface AnalysisOutcome {
  result: DiagnosisResult;
  source: AnalysisSource;
}

export function buildAnalysisWindow(reports: Report[]): { from: string; to: string } {
  const now = Date.parse(DEMO_NOW);
  const from = new Date(now - ANALYSIS_WINDOW_HOURS * 60 * 60 * 1000).toISOString();
  const latest = reports.reduce((max, r) => Math.max(max, Date.parse(r.submittedAt) || 0), now);
  return { from, to: new Date(latest).toISOString() };
}

function isDiagnosisResult(value: unknown): value is DiagnosisResult {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<DiagnosisResult>;
  return typeof v.status === "string" && Array.isArray(v.candidates) && typeof v.engine === "object" && v.engine !== null;
}

export async function runAnalysis(
  assets: Asset[],
  reports: Report[],
  scenarioId: string | null,
): Promise<AnalysisOutcome> {
  const payload = { assets, reports, window: buildAnalysisWindow(reports), scenarioId };
  try {
    const response = await api.post<DiagnosisResult>("/diagnosis/analyze", payload);
    if (!isDiagnosisResult(response.data)) throw new Error("Unexpected response from the analysis service.");
    const source: AnalysisSource = response.data.engine.mode === "live" ? "live" : "server-demonstration";
    return { result: response.data, source };
  } catch {
    const result = runDiagnosis(payload);
    return { result, source: "browser-demonstration" };
  }
}
