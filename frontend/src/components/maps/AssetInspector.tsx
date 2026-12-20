"use client";

import { useMemo } from "react";
import type { Asset, HydraulicSimulationResult, Incident, Report, WorkOrder } from "@/types";
import { Badge, Card, cx, type Tone } from "@/components/common/ui";
import { ASSET_TYPE_LABELS } from "@/data/himadri";
import { buildDownstreamIndex } from "@/engine/faultLocalisation";
import { computeExposure } from "@/engine/exposure";
import ExposureSummary from "@/components/risk/ExposureSummary";
import { formatDateTime, formatNumber, pluralize, SYMPTOM_LABEL, WORK_STATUS_LABEL } from "@/utils/format";

interface AssetInspectorProps {
  asset: Asset | null;
  assets: Asset[];
  reports: Report[];
  workOrders: WorkOrder[];
  incidents: Incident[];
  onSelect: (id: string) => void;
  hydraulicResult?: HydraulicSimulationResult | null;
  className?: string;
}

const TYPE_TONE: Record<Asset["type"], Tone> = {
  source: "navy",
  reservoir: "navy",
  junction: "neutral",
  valve: "warning",
  household: "ice",
  pipeline: "stable",
};

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[9.5rem_1fr] gap-3 py-2 text-sm first:pt-0 last:pb-0">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-ink">{value}</dd>
    </div>
  );
}

export default function AssetInspector({
  asset,
  assets,
  reports,
  workOrders,
  incidents,
  onSelect,
  hydraulicResult,
  className,
}: AssetInspectorProps) {
  const downstream = useMemo(() => buildDownstreamIndex(assets), [assets]);

  const connected = useMemo(() => {
    if (!asset) return [];
    const ids = new Set<string>(asset.connections);
    if (asset.from) ids.add(asset.from);
    if (asset.to) ids.add(asset.to);
    for (const a of assets) {
      if (a.connections.includes(asset.id)) ids.add(a.id);
    }
    ids.delete(asset.id);
    return [...ids].map((id) => assets.find((a) => a.id === id)).filter((a): a is Asset => Boolean(a));
  }, [asset, assets]);

  if (!asset) {
    return (
      <Card className={cx("flex flex-col justify-center bg-ice-mist/35 p-6", className)}>
        <svg viewBox="0 0 36 36" className="h-9 w-9" aria-hidden="true">
          <rect x="1" y="1" width="34" height="34" rx="7" fill="#EDE8DF" stroke="#E4DED4" strokeWidth="1" />
          <circle cx="18" cy="18" r="7" fill="none" stroke="#89847B" strokeWidth="1.4" />
          <circle cx="18" cy="18" r="2.2" fill="#A77B59" />
          <line x1="18" y1="7" x2="18" y2="11" stroke="#363632" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="18" y1="25" x2="18" y2="29" stroke="#363632" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="7" y1="18" x2="11" y2="18" stroke="#363632" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="25" y1="18" x2="29" y2="18" stroke="#363632" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
        <p className="mt-4 text-sm font-semibold text-navy">No asset selected</p>
        <p className="mt-1 text-sm leading-relaxed text-muted">Select any pipeline segment, junction, valve, or household on the map to inspect properties, exposure factors, and maintenance status.</p>
      </Card>
    );
  }

  const down = downstream.get(asset.id) ?? [];
  const affectedIds = new Set(
    reports.filter((r) => r.status === "verified" && r.symptom !== "normal_flow").map((r) => r.householdId),
  );
  const affectedDown = down.filter((h) => affectedIds.has(h));
  const isPipe = asset.type === "pipeline";
  const exposure = isPipe ? computeExposure(asset) : null;

  const pipeOrders = workOrders.filter((w) => w.pipelineId === asset.id);
  const openOrder = pipeOrders.find((w) => w.status !== "resolved");
  const lastResolved = pipeOrders.filter((w) => w.status === "resolved").at(-1);
  const householdReports = asset.type === "household" ? reports.filter((r) => r.householdId === asset.id) : [];
  const incidentIds = new Set(pipeOrders.map((w) => w.incidentId));
  const relatedIncidents = incidents.filter((i) => incidentIds.has(i.id));

  let maintenance = "No maintenance record for this asset.";
  if (openOrder) maintenance = `${openOrder.id} is ${WORK_STATUS_LABEL[openOrder.status].toLowerCase()} · investigation under way`;
  else if (lastResolved) maintenance = `Last repair: ${lastResolved.id}, resolved ${formatDateTime(lastResolved.resolvedAt ?? lastResolved.createdAt)}`;

  return (
    <Card as="section" className={cx("flex flex-col overflow-hidden transition-colors", className)}>
      <div className="border-b border-line bg-ice-mist/55 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={TYPE_TONE[asset.type]}>{ASSET_TYPE_LABELS[asset.type]}</Badge>
          {asset.branch && <Badge tone="neutral">Branch {asset.branch}</Badge>}
        </div>
        <h3 className="mt-3 text-base font-semibold text-navy">{asset.name}</h3>
        <p className="mt-0.5 font-mono text-xs font-medium text-muted" aria-label={`Asset identifier ${asset.id}`}>{asset.id}</p>
      </div>

      <div className="space-y-6 overflow-y-auto p-5">
        <section aria-labelledby={`props-${asset.id}`}>
          <h4 id={`props-${asset.id}`} className="mb-2 text-xs font-medium uppercase tracking-[0.06em] text-muted">Properties</h4>
          <dl>
            <Row label="Location" value={`${asset.lat.toFixed(5)}, ${asset.lng.toFixed(5)}`} />
            <Row label="Elevation" value={`${formatNumber(asset.elevationM)} m`} />
            {asset.lengthM !== null && <Row label="Length" value={`${formatNumber(asset.lengthM)} m`} />}
            {asset.material && <Row label="Material" value={asset.material} />}
            {asset.installYear && <Row label="Installed" value={String(asset.installYear)} />}
            {asset.insulation && <Row label="Insulation" value={asset.insulation} />}
            {asset.exposure && <Row label="Installation" value={asset.exposure} />}
            {asset.burialDepthCm !== null && <Row label="Burial depth" value={`${asset.burialDepthCm} cm`} />}
            {asset.notes && <Row label="Notes" value={asset.notes} />}
          </dl>
        </section>

        {asset.hydraulic && (
          <section aria-labelledby={`hyd-${asset.id}`}>
            <h4 id={`hyd-${asset.id}`} className="mb-2 text-xs font-medium uppercase tracking-[0.06em] text-muted">Hydraulic model</h4>
            <dl>
              <Row label="WNTR type" value={<span className="font-mono text-xs">{asset.hydraulic.wntrType}</span>} />
              {asset.hydraulic.nominalDiameterMm !== undefined && (
                <Row label="Diameter" value={`DN${asset.hydraulic.nominalDiameterMm} (${asset.hydraulic.diameterM} m)`} />
              )}
              {asset.hydraulic.roughness !== undefined && (
                <Row label="Roughness (C)" value={String(asset.hydraulic.roughness)} />
              )}
              {asset.hydraulic.baseHeadM !== undefined && (
                <Row label="Base head" value={`${formatNumber(asset.hydraulic.baseHeadM)} m`} />
              )}
              {asset.hydraulic.baseDemandM3s !== undefined && asset.hydraulic.baseDemandM3s > 0 && (
                <Row label="Base demand" value={`${(asset.hydraulic.baseDemandM3s * 1000).toFixed(3)} L/s`} />
              )}
              {asset.hydraulic.legacyId && (
                <Row label="Legacy ID" value={<span className="font-mono text-xs">{asset.hydraulic.legacyId}</span>} />
              )}
            </dl>
          </section>
        )}

        {hydraulicResult && (isPipe || asset.type === "junction" || asset.type === "household" || asset.type === "reservoir" || asset.type === "source") && (
          <section aria-labelledby={`sim-${asset.id}`} className="rounded-md border border-line bg-sand/55 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h4 id={`sim-${asset.id}`} className="text-xs font-medium uppercase tracking-[0.06em] text-muted">
                WNTR simulation
              </h4>
              <Badge tone={hydraulicResult.target_pipeline === asset.id && hydraulicResult.diameter_factor < 1 ? "critical" : "navy"}>
                {hydraulicResult.scenario.replace("_", " ")}
              </Badge>
            </div>
            <dl>
              {isPipe && hydraulicResult.flows[asset.id] !== undefined && (
                <>
                  <Row
                    label="Flow rate"
                    value={`${(hydraulicResult.flows[asset.id] * 1000).toFixed(3)} L/s (${hydraulicResult.flows[asset.id].toFixed(5)} m³/s)`}
                  />
                  {hydraulicResult.target_pipeline === asset.id && (
                    <Row
                      label="Effective dia."
                      value={`${Math.round(hydraulicResult.diameter_factor * 100)}% of nominal`}
                    />
                  )}
                </>
              )}
              {!isPipe && hydraulicResult.pressures[asset.id] !== undefined && (
                <>
                  <Row
                    label="Pressure"
                    value={
                      <span
                        className={cx(
                          "font-semibold tabular-nums",
                          hydraulicResult.pressures[asset.id] < (hydraulicResult.pressure_threshold_m ?? 10)
                            ? "text-critical-ink"
                            : "text-ink",
                        )}
                      >
                        {hydraulicResult.pressures[asset.id].toFixed(2)} m
                      </span>
                    }
                  />
                  {asset.type === "household" && (
                    <Row
                      label="Status"
                      value={
                        hydraulicResult.pressures[asset.id] < (hydraulicResult.pressure_threshold_m ?? 10)
                          ? `Below threshold (${hydraulicResult.pressure_threshold_m ?? 10} m)`
                          : "Pressure adequate"
                      }
                    />
                  )}
                </>
              )}
            </dl>
          </section>
        )}

        <section aria-labelledby={`conn-${asset.id}`}>
          <h4 id={`conn-${asset.id}`} className="mb-2 text-xs font-medium uppercase tracking-[0.06em] text-muted">Connected assets</h4>
          {connected.length === 0 ? (
            <p className="text-sm text-muted">No connected components recorded.</p>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {connected.slice(0, 12).map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(c.id)}
                    className="rounded border border-line bg-surface px-2 py-1 font-mono text-xs text-ink hover:bg-canvas"
                  >
                    {c.id}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {(isPipe || asset.type === "junction") && (
          <section aria-labelledby={`down-${asset.id}`}>
            <h4 id={`down-${asset.id}`} className="mb-2 text-xs font-medium uppercase tracking-[0.06em] text-muted">Downstream households</h4>
            <p className="text-sm text-ink">
              {pluralize(down.length, "household")} downstream
              {down.length > 0 && <span className="text-muted"> · {affectedDown.length} with a supply problem in the active dataset</span>}
            </p>
          </section>
        )}

        {exposure && (
          <section aria-labelledby={`exp-${asset.id}`}>
            <h4 id={`exp-${asset.id}`} className="mb-2 text-xs font-medium uppercase tracking-[0.06em] text-muted">Winter exposure</h4>
            <ExposureSummary assessment={exposure} />
          </section>
        )}

        {asset.type === "household" && (
          <section aria-labelledby={`hhr-${asset.id}`}>
            <h4 id={`hhr-${asset.id}`} className="mb-2 text-xs font-medium uppercase tracking-[0.06em] text-muted">Related reports</h4>
            {householdReports.length === 0 ? (
              <p className="text-sm text-muted">No reports from this household in the active dataset.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {householdReports.slice(0, 5).map((r) => (
                  <li key={r.id} className="flex justify-between gap-3">
                    <span className="text-ink">{SYMPTOM_LABEL[r.symptom]}</span>
                    <span className="text-muted">{formatDateTime(r.submittedAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {isPipe && (
          <section aria-labelledby={`inc-${asset.id}`}>
            <h4 id={`inc-${asset.id}`} className="mb-2 text-xs font-medium uppercase tracking-[0.06em] text-muted">Related incidents</h4>
            {relatedIncidents.length === 0 ? (
              <p className="text-sm text-muted">No incident is linked to this pipe.</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {relatedIncidents.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-2">
                    <span className="text-ink">{i.id} · {i.title}</span>
                    <Badge tone={i.status === "open" ? "warning" : "neutral"}>{i.status}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section aria-labelledby={`mnt-${asset.id}`}>
          <h4 id={`mnt-${asset.id}`} className="mb-2 text-xs font-medium uppercase tracking-[0.06em] text-muted">Maintenance status</h4>
          <p className="text-sm text-ink">{asset.type === "household" ? "Service connection · no maintenance task" : maintenance}</p>
        </section>
      </div>
    </Card>
  );
}
