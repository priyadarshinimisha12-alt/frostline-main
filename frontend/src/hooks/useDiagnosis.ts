"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { DiagnosisResult } from "@/types";
import { useData } from "@/context/DataContext";
import { runAnalysis, type AnalysisSource } from "@/services/diagnosisService";
import { errorMessage } from "@/services/api";

export interface DiagnosisState {
  result: DiagnosisResult | null;
  source: AnalysisSource | null;
  loading: boolean;
  error: string | null;
  ranAt: string | null;
  run: () => Promise<void>;
}

/**
 * Runs the fault-localisation analysis for the active dataset. The analysis
 * re-runs automatically whenever the underlying reports or topology change.
 */
export function useDiagnosis(): DiagnosisState {
  const { assets, reports, scenario, status } = useData();
  const [result, setResult] = useState<DiagnosisResult | null>(null);
  const [source, setSource] = useState<AnalysisSource | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ranAt, setRanAt] = useState<string | null>(null);
  const requestId = useRef(0);

  const run = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const outcome = await runAnalysis(assets, reports, scenario?.id ?? null);
      if (id !== requestId.current) return;
      setResult(outcome.result);
      setSource(outcome.source);
      setRanAt(new Date().toISOString());
    } catch (e) {
      if (id !== requestId.current) return;
      setError(errorMessage(e, "The analysis could not be completed."));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [assets, reports, scenario]);

  useEffect(() => {
    if (status === "ready") void run();
  }, [run, status]);

  return { result, source, loading, error, ranAt, run };
}
