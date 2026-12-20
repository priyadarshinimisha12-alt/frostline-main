"use client";

import { useMemo, useState } from "react";
import { ThermometerSnowflake } from "lucide-react";
import { Badge, Button, Card, Field, Notice, cx, inputClass } from "@/components/common/ui";
import {
  BackendApiError,
  calculateBackendWinterRisk,
  mapAssetToWinterRiskInputs,
} from "@/services/backendApi";
import type {
  Asset,
  BackendExposureLevel,
  BackendInsulationStatus,
  WinterRiskResult,
} from "@/types";

interface BackendWinterRiskPanelProps {
  pipelines: Asset[];
  selectedPipelineId: string | null;
  onSelectPipeline: (id: string) => void;
}

export default function BackendWinterRiskPanel({
  pipelines,
  selectedPipelineId,
  onSelectPipeline,
}: BackendWinterRiskPanelProps) {
  const activePipe = useMemo(
    () => pipelines.find((p) => p.id === selectedPipelineId) ?? pipelines[0] ?? null,
    [pipelines, selectedPipelineId],
  );

  const mapped = useMemo(
    () => (activePipe ? mapAssetToWinterRiskInputs(activePipe) : null),
    [activePipe],
  );

  // Temperature MUST be explicitly entered by the operator (never silently defaulted).
  const [temperature, setTemperature] = useState<string>("");
  const [exposureOverride, setExposureOverride] = useState<{ pipeId: string; value: BackendExposureLevel } | null>(null);
  const [insulationOverride, setInsulationOverride] = useState<{ pipeId: string; value: BackendInsulationStatus } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<WinterRiskResult | null>(null);

  const exposure: BackendExposureLevel =
    activePipe && exposureOverride?.pipeId === activePipe.id
      ? exposureOverride.value
      : mapped?.exposure_level ?? "medium";

  const insulation: BackendInsulationStatus =
    activePipe && insulationOverride?.pipeId === activePipe.id
      ? insulationOverride.value
      : mapped?.insulation_status ?? "partial";

  const visibleResult = activePipe && result?.pipeline_id === activePipe.id ? result : null;

  const handleAssess = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (temperature.trim() === "") {
      setError("Enter an explicit ambient temperature (°C) before running the winter risk assessment.");
      return;
    }

    const tempVal = Number(temperature);
    if (!Number.isFinite(tempVal) || tempVal < -60 || tempVal > 60) {
      setError("Temperature must be a valid number between -60°C and 60°C.");
      return;
    }

    setLoading(true);
    try {
      const res = await calculateBackendWinterRisk({
        temperature: tempVal,
        exposure_level: exposure,
        insulation_status: insulation,
        pipeline_id: activePipe?.id,
      });
      setResult(res);
    } catch (err) {
      if (err instanceof BackendApiError) {
        setError(err.message);
      } else {
        setError("Failed to compute winter risk assessment from the FastAPI backend.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <ThermometerSnowflake className="h-4 w-4 text-terracotta" aria-hidden="true" />
            Winter Risk Assessment (FastAPI)
          </h2>
          <p className="mt-1 text-xs text-muted">
            Calls <code className="font-mono text-[11px]">POST /api/v1/winter-risk</code> using mapped pipeline metadata and explicit temperature.
          </p>
        </div>
        <Badge tone="warning">Prototype heuristic</Badge>
      </div>

      <form onSubmit={(e) => void handleAssess(e)} className="space-y-3">
        <Field label="Pipeline" htmlFor="wr-pipeline">
          <select
            id="wr-pipeline"
            className={inputClass}
            value={activePipe?.id ?? ""}
            onChange={(e) => onSelectPipeline(e.target.value)}
          >
            {pipelines.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} · {p.name}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Ambient temperature (°C)"
          htmlFor="wr-temperature"
          hint="Required — no live weather sensor feed is connected."
        >
          <input
            id="wr-temperature"
            type="number"
            step="0.5"
            min={-60}
            max={60}
            value={temperature}
            onChange={(e) => setTemperature(e.target.value)}
            placeholder="e.g. -10"
            className={inputClass}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Exposure level" htmlFor="wr-exposure">
            <select
              id="wr-exposure"
              className={inputClass}
              value={exposure}
              onChange={(e) =>
                activePipe &&
                setExposureOverride({
                  pipeId: activePipe.id,
                  value: e.target.value as BackendExposureLevel,
                })
              }
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </Field>

          <Field label="Insulation status" htmlFor="wr-insulation">
            <select
              id="wr-insulation"
              className={inputClass}
              value={insulation}
              onChange={(e) =>
                activePipe &&
                setInsulationOverride({
                  pipeId: activePipe.id,
                  value: e.target.value as BackendInsulationStatus,
                })
              }
            >
              <option value="insulated">Insulated</option>
              <option value="partial">Partial</option>
              <option value="uninsulated">Uninsulated</option>
            </select>
          </Field>
        </div>

        {mapped && mapped.mappingNotes.length > 0 && (
          <p className="text-[11px] text-muted">
            Mapping note: {mapped.mappingNotes.join(" ")}
          </p>
        )}

        <Button type="submit" variant="primary" size="sm" disabled={loading || !activePipe} className="w-full">
          {loading ? "Calculating…" : "Calculate Winter Risk"}
        </Button>
      </form>

      {error && (
        <Notice tone="critical" title="Assessment incomplete">
          {error}
        </Notice>
      )}

      {visibleResult && (
        <div className="space-y-3 border-t border-line pt-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs text-muted">
                {visibleResult.pipeline_id ? `Pipeline ${visibleResult.pipeline_id}` : "Assessment result"}
              </p>
              <p className="mt-0.5 text-2xl font-semibold tabular-nums text-ink">
                {visibleResult.winter_risk_score}
                <span className="text-sm font-normal text-muted"> / 100</span>
              </p>
            </div>
            <Badge
              tone={
                visibleResult.risk_level === "High"
                  ? "critical"
                  : visibleResult.risk_level === "Moderate"
                    ? "warning"
                    : "stable"
              }
            >
              {visibleResult.risk_level} risk
            </Badge>
          </div>

          <div
            className="h-2 w-full overflow-hidden rounded-full bg-line"
            role="img"
            aria-label={`Winter risk score ${visibleResult.winter_risk_score} of 100`}
          >
            <div
              className={cx(
                "h-full rounded-full transition-all",
                visibleResult.risk_level === "High"
                  ? "bg-critical"
                  : visibleResult.risk_level === "Moderate"
                    ? "bg-terracotta"
                    : "bg-warm-grey",
              )}
              style={{ width: `${visibleResult.winter_risk_score}%` }}
            />
          </div>

          {visibleResult.inputs && (
            <p className="text-xs text-muted">
              Inputs: {visibleResult.inputs.temperature}°C · Exposure: {visibleResult.inputs.exposure_level} · Insulation:{" "}
              {visibleResult.inputs.insulation_status}
            </p>
          )}

          {visibleResult.contributing_factors && visibleResult.contributing_factors.length > 0 && (
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-muted">
                  <th className="pb-1 font-medium">Factor</th>
                  <th className="pb-1 font-medium">Value</th>
                  <th className="pb-1 text-right font-medium">Pts</th>
                </tr>
              </thead>
              <tbody>
                {visibleResult.contributing_factors.map((f) => (
                  <tr key={f.factor} className="border-t border-line">
                    <td className="py-1.5 pr-2 text-ink">{f.factor}</td>
                    <td className="py-1.5 pr-2 text-muted">{f.value}</td>
                    <td className="py-1.5 text-right tabular-nums text-ink">{f.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <p className="text-[11px] leading-relaxed text-muted">
            {visibleResult.limitations?.[0] ??
              "Prototype rule-based heuristic only — not a scientifically validated pipe-freezing predictor."}
          </p>
        </div>
      )}
    </Card>
  );
}
