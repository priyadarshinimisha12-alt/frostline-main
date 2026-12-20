"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { useDiagnosis } from "@/hooks/useDiagnosis";
import { Badge, Card, EmptyState, Field, Notice, PageHeader, SegmentedControl, Skeleton, cx, inputClass } from "@/components/common/ui";
import AssetInspector from "@/components/maps/AssetInspector";
import ExposureSummary from "@/components/risk/ExposureSummary";
import BackendWinterRiskPanel from "@/components/risk/BackendWinterRiskPanel";
import { deriveExposure, deriveHouseholdStates, deriveSegmentStates } from "@/utils/network";
import { ASSET_TYPE_LABELS, BRANCH_IDS, BRANCH_NAMES } from "@/data/himadri";
import type { Asset, AssetType, ExposureAssessment } from "@/types";

const NetworkMap = dynamic(() => import("@/components/maps/NetworkMap"), {
  ssr: false,
  loading: () => <Skeleton className="h-full min-h-[420px] w-full rounded-lg" />,
});
const MapLegend = dynamic(() => import("@/components/maps/NetworkMap").then((m) => m.MapLegend), { ssr: false });

type ViewMode = "network" | "risk";
type HouseholdFilter = "all" | "affected" | "normal" | "none";

const TYPE_OPTIONS: { value: AssetType | "reservoir"; label: string }[] = [
  { value: "pipeline", label: "Pipelines" },
  { value: "junction", label: "Junctions" },
  { value: "valve", label: "Valves" },
  { value: "household", label: "Households" },
  { value: "source", label: "Source & reservoir" },
];

export default function NetworkPage() {
  const data = useData();
  const { user } = useAuth();
  const diagnosis = useDiagnosis();
  const [mode, setMode] = useState<ViewMode>("network");
  const [types, setTypes] = useState<string[]>(TYPE_OPTIONS.map((t) => t.value));
  const [branch, setBranch] = useState<string>("");
  const [household, setHousehold] = useState<HouseholdFilter>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);

  // Opened from another page (e.g. "Open asset location").
  useEffect(() => {
    if (data.focusAssetId) {
      setSelectedId(data.focusAssetId);
      setFocusId(data.focusAssetId);
      data.setFocusAssetId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.focusAssetId]);

  const householdIds = useMemo(() => data.assets.filter((a) => a.type === "household").map((a) => a.id), [data.assets]);
  const householdStates = useMemo(() => deriveHouseholdStates(data.reports, householdIds), [data.reports, householdIds]);
  const segmentStates = useMemo(
    () => deriveSegmentStates(data.workOrders, diagnosis.result?.candidates ?? []),
    [data.workOrders, diagnosis.result],
  );
  const exposure = useMemo(() => deriveExposure(data.assets), [data.assets]);

  const visibleTypes = useMemo<AssetType[]>(() => {
    const out: AssetType[] = [];
    if (types.includes("pipeline")) out.push("pipeline");
    if (types.includes("junction")) out.push("junction");
    if (types.includes("valve")) out.push("valve");
    if (types.includes("household")) out.push("household");
    if (types.includes("source")) out.push("source", "reservoir");
    return out;
  }, [types]);

  const filteredAssets = useMemo(
    () =>
      data.assets.filter((a) => {
        if (a.type === "household" && household !== "all" && householdStates[a.id] !== household) return false;
        return true;
      }),
    [data.assets, household, householdStates],
  );

  const listAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.assets
      .filter((a) => visibleTypes.includes(a.type))
      .filter((a) => !branch || a.branch === branch || a.branch === null)
      .filter((a) => !q || a.id.toLowerCase().includes(q) || a.name.toLowerCase().includes(q))
      .slice(0, 40);
  }, [data.assets, visibleTypes, branch, search]);

  const riskRanking = useMemo(
    () =>
      data.assets
        .filter((a): a is Asset => a.type === "pipeline")
        .map((a) => ({ asset: a, assessment: exposure.assessments[a.id] as ExposureAssessment }))
        .sort((x, y) => y.assessment.index - x.assessment.index || x.asset.id.localeCompare(y.asset.id)),
    [data.assets, exposure],
  );

  const selected = data.assets.find((a) => a.id === selectedId) ?? null;
  const toggleType = (value: string) =>
    setTypes((list) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]));

  const select = (id: string) => {
    setSelectedId(id);
    setFocusId(id);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Himadri-01 · Network"
        title="Village Network"
        description={
          user?.role === "technician"
            ? "Locate pipes, valves and households assigned to your work orders."
            : "Interactive network view with asset selection, filters, and an infrastructure risk view."
        }
        actions={
          <SegmentedControl<ViewMode>
            label="Map view"
            value={mode}
            onChange={setMode}
            options={[
              { value: "network", label: "Network View" },
              { value: "risk", label: "Infrastructure Risk View" },
            ]}
          />
        }
      />

      {data.networkSource === "demonstration" && (
        <Notice tone="warning" title="Demonstration dataset · FastAPI backend unavailable">
          {data.networkError ?? "Showing the local Himadri-01 demonstration topology instead of live backend data."}
        </Notice>
      )}

      {data.networkSource === "backend" && (
        <Notice tone="info" title="Canonical network loaded from FastAPI backend">
          Displaying the live HIMADRI-01 five-branch topology ({data.assets.length} assets, 40 households) returned by <code className="font-mono text-xs">GET /api/v1/network</code>.
        </Notice>
      )}

      {mode === "risk" && (
        <Notice tone="info" title="Relative winter exposure vs prototype winter risk score">
          Recorded exposure scores are built from pipe material, insulation, burial depth, installation type and elevation. For temperature-sensitive scoring, use the FastAPI Winter Risk panel below — it requires an explicit ambient temperature and is a prototype heuristic, not a validated freezing predictor.
        </Notice>
      )}

      <Card className="p-4">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_repeat(2,minmax(0,1fr))]">
          <fieldset className="min-w-0">
            <legend className="mb-2 text-xs font-medium uppercase tracking-[0.06em] text-muted">Asset types</legend>
            <div className="flex flex-wrap gap-1.5">
              {TYPE_OPTIONS.map((opt) => {
                const on = types.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleType(opt.value)}
                    className={cx(
                      "h-8 rounded-md border px-2.5 text-xs font-medium transition-colors",
                      on ? "border-navy bg-navy text-white" : "border-line bg-surface text-muted hover:text-ink",
                    )}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
          <Field label="Branch" htmlFor="branch-filter">
            <select id="branch-filter" className={inputClass} value={branch} onChange={(e) => setBranch(e.target.value)}>
              <option value="">All branches</option>
              {BRANCH_IDS.map((b) => (
                <option key={b} value={b}>
                  Branch {b} · {BRANCH_NAMES[b]}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Households" htmlFor="household-filter">
            <select
              id="household-filter"
              className={inputClass}
              value={household}
              onChange={(e) => setHousehold(e.target.value as HouseholdFilter)}
            >
              <option value="all">All households</option>
              <option value="affected">Supply problem reported</option>
              <option value="normal">Normal flow reported</option>
              <option value="none">No verified report</option>
            </select>
          </Field>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-4">
          <div className="overflow-hidden rounded-lg border border-line bg-ice-mist/35 p-3">
            {data.status === "loading" ? (
              <Skeleton className="h-[560px] w-full rounded-lg" />
            ) : (
              <NetworkMap
                assets={filteredAssets}
                visibleTypes={visibleTypes}
                visibleBranches={branch ? [branch] : []}
                householdStates={householdStates}
                segmentStates={mode === "network" ? segmentStates : {}}
                exposureClasses={exposure.classes}
                mode={mode}
                selectedId={selectedId}
                onSelect={select}
                focusId={focusId}
                height={560}
              />
            )}
          </div>
          <MapLegend mode={mode} />
          <p className="text-xs text-muted">
            Map tiles © OpenStreetMap contributors. If tiles fail to load, the network is still shown and every item remains selectable.
          </p>
        </div>

        <div className="min-w-0 space-y-4">
          <AssetInspector
            asset={selected}
            assets={data.assets}
            reports={data.reports}
            workOrders={data.workOrders}
            incidents={data.incidents}
            hydraulicResult={data.hydraulicResult}
            onSelect={select}
          />

          {mode === "risk" ? (
            <>
              <BackendWinterRiskPanel
                pipelines={riskRanking.map((r) => r.asset)}
                selectedPipelineId={selected?.type === "pipeline" ? selected.id : null}
                onSelectPipeline={select}
              />
              <Card className="p-5">
                <h2 className="text-sm font-semibold text-ink">Highest recorded exposure</h2>
                <p className="mt-1 text-xs text-muted">Pipelines ordered by relative exposure index. Select one to inspect the factors.</p>
                <ol className="mt-3 divide-y divide-line">
                  {riskRanking.slice(0, 8).map(({ asset, assessment }, i) => (
                    <li key={asset.id}>
                      <button
                        type="button"
                        onClick={() => select(asset.id)}
                        className="flex w-full items-center justify-between gap-3 py-2.5 text-left text-sm hover:text-navy"
                      >
                        <span className="min-w-0">
                          <span className="tabular-nums text-muted">{i + 1}.</span>{" "}
                          <span className="font-mono text-xs text-ink">{asset.id}</span>
                          <span className="block truncate text-xs text-muted">{asset.name}</span>
                        </span>
                        <Badge tone={assessment.class === "high" ? "critical" : assessment.class === "moderate" ? "warning" : "neutral"}>
                          {assessment.index}
                        </Badge>
                      </button>
                    </li>
                  ))}
                </ol>
                {selected?.type === "pipeline" && exposure.assessments[selected.id] && (
                  <div className="mt-5 border-t border-line pt-5">
                    <h3 className="mb-3 text-sm font-semibold text-ink">Why {selected.id} is classified this way</h3>
                    <ExposureSummary assessment={exposure.assessments[selected.id]} />
                  </div>
                )}
              </Card>
            </>
          ) : (
            <Card className="flex flex-col p-5">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-ink">Asset list</h2>
                  <p className="text-xs text-muted">Search by identifier or name</p>
                </div>
              </div>
              <label className="relative mt-3 block">
                <span className="sr-only">Search assets</span>
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="e.g. P-D2 or HH-C03"
                  className={`${inputClass} pl-9`}
                />
              </label>
              {listAssets.length === 0 ? (
                <EmptyState title="No matching assets" description="Adjust the asset types, branch or search text." className="py-6" />
              ) : (
                <ul className="mt-3 max-h-72 divide-y divide-line overflow-y-auto">
                  {listAssets.map((a) => (
                    <li key={a.id}>
                      <button
                        type="button"
                        onClick={() => select(a.id)}
                        aria-current={a.id === selectedId ? "true" : undefined}
                        className={cx(
                          "flex w-full items-center justify-between gap-3 py-2 text-left text-sm hover:text-navy",
                          a.id === selectedId && "font-medium text-navy",
                        )}
                      >
                        <span className="min-w-0">
                          <span className="font-mono text-xs">{a.id}</span>
                          <span className="block truncate text-xs text-muted">{a.name}</span>
                        </span>
                        <span className="shrink-0 text-xs text-muted">{ASSET_TYPE_LABELS[a.type]}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
