"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Activity, BarChart3, Play, RefreshCw } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  Field,
  Notice,
  SectionHeading,
  Skeleton,
  StatTile,
  cx,
  inputClass,
} from "@/components/common/ui";
import { useData } from "@/context/DataContext";
import {
  BackendApiError,
  fetchResponseComparison,
  runHydraulicSimulation,
} from "@/services/backendApi";
import type {
  AssetType,
  HydraulicScenario,
  ResponseComparisonResult,
} from "@/types";

const NetworkMap = dynamic(() => import("@/components/maps/NetworkMap"), {
  ssr: false,
  loading: () => <Skeleton className="h-[420px] w-full rounded-lg" />,
});
const MapLegend = dynamic(
  () => import("@/components/maps/NetworkMap").then((m) => m.MapLegend),
  { ssr: false },
);

const MAP_TYPES: AssetType[] = [
  "source",
  "reservoir",
  "junction",
  "valve",
  "household",
  "pipeline",
];

const HYDRAULIC_SCENARIOS: { value: HydraulicScenario; label: string; factorHint: string }[] = [
  { value: "baseline", label: "Baseline (Normal)", factorHint: "100% diameter" },
  { value: "partial_restriction", label: "Partial Restriction", factorHint: "60% diameter" },
  { value: "severe_restriction", label: "Severe Restriction", factorHint: "35% diameter" },
];

export default function HydraulicLab() {
  const data = useData();
  const pipelines = useMemo(
    () =>
      data.assets
        .filter((a) => a.type === "pipeline")
        .sort((a, b) => a.id.localeCompare(b.id)),
    [data.assets],
  );

  const [scenario, setScenario] = useState<HydraulicScenario>("baseline");
  const [targetPipeline, setTargetPipeline] = useState<string>("P-T2");
  const [useCustomSeverity, setUseCustomSeverity] = useState(false);
  const [customFactor, setCustomFactor] = useState("0.50");
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);
  const [selectedMapId, setSelectedMapId] = useState<string | null>(null);
  const [tableTab, setTableTab] = useState<"pressures" | "flows">("pressures");

  const [compLoading, setCompLoading] = useState(false);
  const [compError, setCompError] = useState<string | null>(null);
  const [comparison, setComparison] = useState<ResponseComparisonResult | null>(null);

  const result = data.hydraulicResult;

  const handleRunSimulation = async () => {
    setSimError(null);
    let severityOverride: number | undefined;
    if (useCustomSeverity && scenario !== "baseline") {
      const parsed = Number(customFactor);
      if (!Number.isFinite(parsed) || parsed < 0.1 || parsed > 1.0) {
        setSimError("Custom diameter factor must be between 0.10 and 1.00.");
        return;
      }
      severityOverride = parsed;
    }

    setSimLoading(true);
    try {
      const res = await runHydraulicSimulation({
        scenario,
        target_pipeline: targetPipeline,
        ...(severityOverride !== undefined ? { severity_factor: severityOverride } : {}),
      });
      data.setHydraulicResult(res);
      setSelectedMapId(res.target_pipeline);
    } catch (err) {
      if (err instanceof BackendApiError) {
        setSimError(err.message);
      } else {
        setSimError("Hydraulic simulation failed. Verify the FastAPI backend is running.");
      }
    } finally {
      setSimLoading(false);
    }
  };

  const handleRunComparison = async () => {
    setCompError(null);
    setCompLoading(true);
    try {
      const incidentFactor =
        useCustomSeverity && Number(customFactor) >= 0.1 && Number(customFactor) <= 0.9
          ? Number(customFactor)
          : 0.35;
      const res = await fetchResponseComparison({
        targetPipeline,
        incidentFactor,
      });
      setComparison(res);
    } catch (err) {
      if (err instanceof BackendApiError) {
        setCompError(err.message);
      } else {
        setCompError("Response strategy comparison failed. Verify the FastAPI backend is running.");
      }
    } finally {
      setCompLoading(false);
    }
  };

  const sortedPressures = useMemo(() => {
    if (!result) return [];
    return Object.entries(result.pressures)
      .filter(([id]) => id !== "SRC-01")
      .sort((a, b) => a[1] - b[1]);
  }, [result]);

  const sortedFlows = useMemo(() => {
    if (!result) return [];
    const source = result.pipeline_flows ?? result.flows;
    return Object.entries(source).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  }, [result]);

  const maxStrategyPressure = useMemo(() => {
    if (!comparison) return 1;
    const vals = comparison.strategies.map((s) => Math.max(0, s.minimum_pressure));
    return Math.max(10, ...vals);
  }, [comparison]);

  return (
    <div className="space-y-8">
      <section aria-labelledby="hydraulic-lab-heading" className="space-y-4">
        <SectionHeading
          id="hydraulic-lab-heading"
          title="Hydraulic Simulation Engine (WNTR / EPANET)"
          description="Runs steady-state hydraulic simulations directly on the Python FastAPI backend. Separate from the report-based fault localisation simulator below."
          actions={
            <Badge tone={data.backendStatus === "connected" ? "stable" : "warning"}>
              {data.backendStatus === "connected"
                ? "Live FastAPI + WNTR"
                : "FastAPI backend unavailable"}
            </Badge>
          }
        />

        {data.backendStatus !== "connected" && (
          <Notice tone="warning" title="FastAPI hydraulic backend is not reachable">
            Hydraulic simulations require the Python FastAPI service running at{" "}
            <code className="font-mono text-xs">FROSTLINE_BACKEND_URL</code> (default{" "}
            <code className="font-mono text-xs">http://127.0.0.1:8000</code>). Failed live
            simulations are never replaced with fabricated pressure or flow values.
          </Notice>
        )}

        <Card className="space-y-5 p-5">
          <div className="grid gap-4 md:grid-cols-3">
            <Field label="Hydraulic scenario" htmlFor="hyd-scenario">
              <select
                id="hyd-scenario"
                className={inputClass}
                value={scenario}
                onChange={(e) => setScenario(e.target.value as HydraulicScenario)}
              >
                {HYDRAULIC_SCENARIOS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label} ({s.factorHint})
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Target pipeline" htmlFor="hyd-pipeline">
              <select
                id="hyd-pipeline"
                className={inputClass}
                value={targetPipeline}
                onChange={(e) => setTargetPipeline(e.target.value)}
              >
                {pipelines.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} · {p.name}
                  </option>
                ))}
              </select>
            </Field>

            <div className="flex flex-col justify-end">
              <label className="mb-1.5 flex items-center gap-2 text-xs text-muted">
                <input
                  type="checkbox"
                  checked={useCustomSeverity}
                  disabled={scenario === "baseline"}
                  onChange={(e) => setUseCustomSeverity(e.target.checked)}
                />
                Override diameter factor (0.10–1.00)
              </label>
              <input
                type="number"
                min={0.1}
                max={1.0}
                step={0.05}
                disabled={!useCustomSeverity || scenario === "baseline"}
                value={customFactor}
                onChange={(e) => setCustomFactor(e.target.value)}
                className={inputClass}
                aria-label="Custom diameter factor"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              onClick={() => void handleRunSimulation()}
              disabled={simLoading}
              icon={
                simLoading ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )
              }
            >
              {simLoading ? "Running WNTR…" : "Run Hydraulic Simulation"}
            </Button>

            <Button
              variant="secondary"
              onClick={() => void handleRunComparison()}
              disabled={compLoading}
              icon={<BarChart3 className="h-4 w-4" />}
            >
              {compLoading ? "Comparing…" : "Compare Response Strategies"}
            </Button>

            {result && (
              <span className="text-xs text-muted">
                Last run: <span className="font-mono text-ink">{result.scenario}</span> on{" "}
                <span className="font-mono text-ink">{result.target_pipeline}</span> (
                {result.execution_time_ms ?? "—"} ms)
              </span>
            )}
          </div>

          {simError && (
            <Notice tone="critical" title="Hydraulic simulation error">
              {simError}
            </Notice>
          )}
        </Card>

        {result && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line xl:grid-cols-4">
              <StatTile
                borderless
                label="Minimum pressure"
                value={`${result.minimum_pressure.toFixed(2)} m`}
                hint={
                  result.baseline_comparison?.min_pressure_delta_m !== undefined
                    ? `Δ ${result.baseline_comparison.min_pressure_delta_m.toFixed(2)} m vs baseline`
                    : "All junctions steady-state"
                }
                icon={<Activity className="h-4 w-4" />}
                tone={result.minimum_pressure < (result.pressure_threshold_m ?? 10) ? "critical" : "stable"}
              />
              <StatTile
                borderless
                label="Average pressure"
                value={`${(result.average_pressure ?? 0).toFixed(2)} m`}
                hint={
                  result.baseline_comparison?.avg_pressure_delta_m !== undefined
                    ? `Δ ${result.baseline_comparison.avg_pressure_delta_m.toFixed(2)} m vs baseline`
                    : "Across network junctions"
                }
                icon={<Activity className="h-4 w-4" />}
                tone="navy"
              />
              <StatTile
                borderless
                label="Demand satisfaction"
                value={`${(result.demand_satisfaction_pct ?? 100).toFixed(1)}%`}
                hint={`Households ≥ ${result.pressure_threshold_m ?? 10} m`}
                icon={<Activity className="h-4 w-4" />}
                tone={(result.demand_satisfaction_pct ?? 100) < 90 ? "warning" : "stable"}
              />
              <StatTile
                borderless
                label="Affected households"
                value={`${result.affected_households ?? 0} / ${result.total_households ?? 40}`}
                hint={`Effective dia: ${Math.round(result.diameter_factor * 100)}% of nominal`}
                icon={<Activity className="h-4 w-4" />}
                tone={(result.affected_households ?? 0) > 0 ? "critical" : "stable"}
              />
            </div>

            {result.has_negative_pressure && (
              <Notice tone="critical" title="Negative simulated pressure detected">
                One or more junctions dropped below 0 m pressure under demand-driven WNTR simulation.
                In a real gravity network, supply would be severely curtailed or interrupted at those nodes.
              </Notice>
            )}

            <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              <div className="space-y-3">
                <div className="overflow-hidden rounded-lg border border-line bg-ice-mist/35 p-3">
                  <NetworkMap
                    assets={data.assets}
                    visibleTypes={MAP_TYPES}
                    visibleBranches={[]}
                    householdStates={{}}
                    segmentStates={{}}
                    exposureClasses={{}}
                    mode="hydraulic"
                    hydraulicResult={result}
                    selectedId={selectedMapId}
                    onSelect={setSelectedMapId}
                    focusId={null}
                    height={420}
                    ariaLabel="Hydraulic simulation results map"
                  />
                </div>
                <MapLegend mode="hydraulic" />
              </div>

              <Card className="flex flex-col p-5">
                <div className="flex items-center justify-between gap-2 border-b border-line pb-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTableTab("pressures")}
                      className={cx(
                        "rounded px-2.5 py-1 text-xs font-medium",
                        tableTab === "pressures"
                          ? "bg-navy text-white"
                          : "bg-sand text-muted hover:text-ink",
                      )}
                    >
                      Node Pressures ({sortedPressures.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTableTab("flows")}
                      className={cx(
                        "rounded px-2.5 py-1 text-xs font-medium",
                        tableTab === "flows"
                          ? "bg-navy text-white"
                          : "bg-sand text-muted hover:text-ink",
                      )}
                    >
                      Pipeline Flows ({sortedFlows.length})
                    </button>
                  </div>
                  <Badge tone="neutral">{result.engine?.mode ?? "live"}</Badge>
                </div>

                <div className="mt-3 max-h-[340px] overflow-auto">
                  {tableTab === "pressures" ? (
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-surface text-left text-muted">
                        <tr>
                          <th className="py-1.5 font-medium">Node</th>
                          <th className="py-1.5 text-right font-medium">Pressure (m)</th>
                          <th className="py-1.5 text-right font-medium">State</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {sortedPressures.map(([nodeId, p]) => {
                          const below = p < (result.pressure_threshold_m ?? 10);
                          return (
                            <tr
                              key={nodeId}
                              onClick={() => setSelectedMapId(nodeId)}
                              className={cx(
                                "cursor-pointer hover:bg-sand/50",
                                selectedMapId === nodeId && "bg-sand/70",
                              )}
                            >
                              <td className="py-1.5 font-mono text-ink">{nodeId}</td>
                              <td
                                className={cx(
                                  "py-1.5 text-right font-mono tabular-nums",
                                  below ? "font-semibold text-critical-ink" : "text-ink",
                                )}
                              >
                                {p.toFixed(2)}
                              </td>
                              <td className="py-1.5 text-right">
                                {below ? (
                                  <Badge tone="critical">Low</Badge>
                                ) : (
                                  <Badge tone="neutral">OK</Badge>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  ) : (
                    <table className="w-full text-xs">
                      <thead className="sticky top-0 bg-surface text-left text-muted">
                        <tr>
                          <th className="py-1.5 font-medium">Pipeline</th>
                          <th className="py-1.5 text-right font-medium">Flow (L/s)</th>
                          <th className="py-1.5 text-right font-medium">Flow (m³/s)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {sortedFlows.map(([pipeId, f]) => (
                          <tr
                            key={pipeId}
                            onClick={() => setSelectedMapId(pipeId)}
                            className={cx(
                              "cursor-pointer hover:bg-sand/50",
                              selectedMapId === pipeId && "bg-sand/70",
                              result.target_pipeline === pipeId &&
                                result.diameter_factor < 1 &&
                                "bg-critical/[0.06]",
                            )}
                          >
                            <td className="py-1.5 font-mono text-ink">{pipeId}</td>
                            <td className="py-1.5 text-right font-mono tabular-nums text-ink">
                              {(f * 1000).toFixed(3)}
                            </td>
                            <td className="py-1.5 text-right font-mono tabular-nums text-muted">
                              {f.toFixed(6)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
                <p className="mt-3 text-[11px] text-muted">
                  Solver: {result.engine?.name ?? "WNTR"} {result.engine?.version ?? ""} ·{" "}
                  {result.engine?.solver ?? "steady-state"}
                </p>
              </Card>
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="response-comp-heading" className="space-y-4">
        <SectionHeading
          id="response-comp-heading"
          title="Response Strategy Comparison"
          description="Evaluates four restoration strategies starting from the exact same restricted incident pipeline via GET /api/v1/response-comparison."
        />

        {compError && (
          <Notice tone="critical" title="Response comparison error">
            {compError}
          </Notice>
        )}

        {!comparison ? (
          <Card className="flex flex-wrap items-center justify-between gap-4 p-5 text-sm text-muted">
            <p>
              Click <span className="font-medium text-ink">Compare Response Strategies</span> above to evaluate No Action, Partial Repair, Major Repair, and Full Restoration on{" "}
              <span className="font-mono text-ink">{targetPipeline}</span>.
            </p>
          </Card>
        ) : (
          <Card className="space-y-5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-ink">{comparison.scenario}</p>
                <p className="text-xs text-muted">
                  Target pipe <span className="font-mono text-ink">{comparison.target_pipeline}</span> ·
                  Starting incident diameter:{" "}
                  {Math.round((comparison.incident_diameter_factor ?? 0.35) * 100)}% of nominal (
                  {comparison.nominal_diameter_m ? `${(comparison.nominal_diameter_m * 1000).toFixed(0)} mm` : "—"})
                </p>
              </div>
              <Badge tone="neutral">{comparison.engine?.name ?? "WNTR"}</Badge>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-sm">
                <thead className="border-b border-line text-left text-xs text-muted">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Strategy</th>
                    <th className="py-2 pr-3 text-right font-medium">Diameter</th>
                    <th className="py-2 pr-3 text-right font-medium">Min pressure</th>
                    <th className="py-2 pr-3 text-right font-medium">Avg pressure</th>
                    <th className="py-2 pr-3 text-right font-medium">Demand sat.</th>
                    <th className="py-2 pr-3 text-right font-medium">Affected HH</th>
                    <th className="py-2 font-medium">Feasibility</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {comparison.strategies.map((s) => (
                    <tr key={s.strategy}>
                      <td className="py-3 pr-3">
                        <p className="font-medium text-ink">{s.strategy}</p>
                        {s.description && <p className="text-xs text-muted">{s.description}</p>}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono text-xs tabular-nums text-ink">
                        {s.diameter_factor !== undefined ? `${Math.round(s.diameter_factor * 100)}%` : "—"}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums text-ink">
                        {s.minimum_pressure.toFixed(2)} m
                        {s.gain_over_no_action_m !== undefined && s.gain_over_no_action_m > 0 && (
                          <span className="block text-[11px] text-muted">
                            +{s.gain_over_no_action_m.toFixed(2)} m
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-right font-mono tabular-nums text-ink">
                        {s.average_pressure !== undefined ? `${s.average_pressure.toFixed(2)} m` : "—"}
                      </td>
                      <td className="py-3 pr-3 text-right tabular-nums text-ink">
                        {s.demand_satisfaction_pct !== undefined ? `${s.demand_satisfaction_pct.toFixed(1)}%` : "—"}
                      </td>
                      <td className="py-3 pr-3 text-right tabular-nums text-ink">
                        {s.affected_households !== undefined
                          ? `${s.affected_households} / ${s.total_households ?? 40}`
                          : "—"}
                      </td>
                      <td className="py-3">
                        <Badge
                          tone={
                            s.hydraulic_feasibility === "feasible"
                              ? "stable"
                              : s.hydraulic_feasibility === "marginal"
                                ? "warning"
                                : "critical"
                          }
                        >
                          {s.hydraulic_feasibility === "infeasible_negative_pressure"
                            ? "Negative pressure"
                            : s.hydraulic_feasibility ?? "—"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-2.5 border-t border-line pt-4">
              <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted">
                Minimum pressure by strategy (m)
              </p>
              {comparison.strategies.map((s) => {
                const widthPct = Math.max(
                  0,
                  Math.min(100, (Math.max(0, s.minimum_pressure) / maxStrategyPressure) * 100),
                );
                return (
                  <div key={s.strategy} className="grid grid-cols-[120px_1fr_76px] items-center gap-3 text-xs">
                    <span className="truncate font-medium text-ink">{s.strategy}</span>
                    <div className="h-3 overflow-hidden rounded bg-sand">
                      <div
                        className={cx(
                          "h-full rounded transition-all",
                          s.hydraulic_feasibility === "feasible"
                            ? "bg-ink"
                            : s.hydraulic_feasibility === "marginal"
                              ? "bg-terracotta"
                              : "bg-critical",
                        )}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <span className="text-right font-mono tabular-nums text-ink">
                      {s.minimum_pressure.toFixed(2)} m
                    </span>
                  </div>
                );
              })}
            </div>

            {comparison.limitations && comparison.limitations.length > 0 && (
              <p className="text-[11px] leading-relaxed text-muted">
                {comparison.limitations.join(" ")}
              </p>
            )}
          </Card>
        )}
      </section>
    </div>
  );
}
