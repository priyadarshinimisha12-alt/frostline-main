"use client";

import { useMemo, useState } from "react";
import { Search, Boxes } from "lucide-react";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { Badge, Card, EmptyState, ErrorState, Field, PageHeader, Skeleton, cx, inputClass } from "@/components/common/ui";
import AssetInspector from "@/components/maps/AssetInspector";
import AssetEditor from "@/components/assets/AssetEditor";
import { ASSET_TYPE_LABELS, BRANCH_IDS, BRANCH_NAMES } from "@/data/himadri";
import { formatNumber } from "@/utils/format";
import type { Asset, AssetType } from "@/types";

const TYPE_FILTERS: (AssetType | "all")[] = ["all", "pipeline", "junction", "valve", "household", "source", "reservoir"];

export default function AssetsPage() {
  const data = useData();
  const { user } = useAuth();
  const canEdit = user?.role === "operator";
  const [query, setQuery] = useState("");
  const [type, setType] = useState<AssetType | "all">("all");
  const [branch, setBranch] = useState("all");
  const [exposure, setExposure] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.assets.filter((a) => {
      if (q && !a.id.toLowerCase().includes(q) && !a.name.toLowerCase().includes(q)) return false;
      if (type !== "all" && a.type !== type) return false;
      if (branch !== "all" && a.branch !== branch) return false;
      if (exposure !== "all" && a.exposure !== exposure) return false;
      return true;
    });
  }, [data.assets, query, type, branch, exposure]);

  const selected: Asset | null = data.assets.find((a) => a.id === selectedId) ?? null;

  if (data.status === "error") {
    return <ErrorState title="Assets could not be loaded" message={data.error ?? ""} onRetry={() => void data.reload()} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Himadri-01 · Asset register"
        title="Infrastructure Assets"
        description={
          canEdit
            ? "Review every recorded asset and maintain pipeline records used by the exposure assessment and fault analysis."
            : "Review recorded assets, locations and connections. Records are read-only for field technicians."
        }
      />

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
          <label className="relative block">
            <span className="mb-1.5 block text-sm font-medium text-ink">Search</span>
            <Search className="pointer-events-none absolute left-3 top-[2.45rem] h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input type="search" className={`${inputClass} pl-9`} placeholder="Asset ID or name" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <Field label="Asset type" htmlFor="asset-type">
            <select id="asset-type" className={inputClass} value={type} onChange={(e) => setType(e.target.value as AssetType | "all")}>
              {TYPE_FILTERS.map((t) => (
                <option key={t} value={t}>{t === "all" ? "All types" : ASSET_TYPE_LABELS[t]}</option>
              ))}
            </select>
          </Field>
          <Field label="Branch" htmlFor="asset-branch">
            <select id="asset-branch" className={inputClass} value={branch} onChange={(e) => setBranch(e.target.value)}>
              <option value="all">All branches</option>
              {BRANCH_IDS.map((b) => (
                <option key={b} value={b}>Branch {b} · {BRANCH_NAMES[b]}</option>
              ))}
            </select>
          </Field>
          <Field label="Installation" htmlFor="asset-exposure">
            <select id="asset-exposure" className={inputClass} value={exposure} onChange={(e) => setExposure(e.target.value)}>
              <option value="all">Any installation</option>
              <option value="Buried">Buried</option>
              <option value="Partially exposed">Partially exposed</option>
              <option value="Exposed">Exposed</option>
            </select>
          </Field>
        </div>
        <p className="mt-3 text-sm text-muted">{rows.length} of {data.assets.length} assets</p>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          {data.status === "loading" ? (
            <Card className="space-y-3 p-5">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</Card>
          ) : rows.length === 0 ? (
            <Card>
              <EmptyState icon={<Boxes className="h-4 w-4" />} title="No assets match these filters" description="Clear the search or filters to see the full register." />
            </Card>
          ) : (
            <Card className="overflow-hidden">
              <div className="max-h-[70vh] overflow-auto">
                <table className="w-full min-w-[860px] text-sm">
                  <thead className="sticky top-0 z-10 border-b border-line bg-ice-mist text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted">
                    <tr>
                      <th scope="col" className="px-4 py-3">Identifier</th>
                      <th scope="col" className="px-4 py-3">Type</th>
                      <th scope="col" className="px-4 py-3">Location</th>
                      <th scope="col" className="px-4 py-3 text-right">Elevation</th>
                      <th scope="col" className="px-4 py-3">Material</th>
                      <th scope="col" className="px-4 py-3">Installed</th>
                      <th scope="col" className="px-4 py-3">Insulation</th>
                      <th scope="col" className="px-4 py-3">Installation</th>
                      <th scope="col" className="px-4 py-3 text-right">Links</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {rows.map((a) => (
                      <tr
                        key={a.id}
                        onClick={() => setSelectedId(a.id)}
                        className={cx("cursor-pointer transition-colors hover:bg-ice-mist/35", selectedId === a.id && "bg-ice-mist/55")}
                      >
                        <td className="px-4 py-2.5">
                          <button type="button" onClick={() => setSelectedId(a.id)} className="font-mono text-xs font-medium text-ink hover:underline">
                            {a.id}
                          </button>
                        </td>
                        <td className="px-4 py-2.5"><Badge tone="neutral">{ASSET_TYPE_LABELS[a.type]}</Badge></td>
                        <td className="px-4 py-2.5 font-mono text-xs text-muted">{a.lat.toFixed(4)}, {a.lng.toFixed(4)}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-ink">{formatNumber(a.elevationM, " m")}</td>
                        <td className="px-4 py-2.5 text-ink">{a.material ?? "—"}</td>
                        <td className="px-4 py-2.5 tabular-nums text-ink">{a.installYear ?? "—"}</td>
                        <td className="px-4 py-2.5 text-ink">{a.insulation ?? "—"}</td>
                        <td className="px-4 py-2.5 text-ink">{a.exposure ?? "—"}</td>
                        <td className="px-4 py-2.5 text-right tabular-nums text-muted">{a.connections.length}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>

        <div className="min-w-0 space-y-6">
          {selected ? (
            <>
              <AssetInspector
                asset={selected}
                assets={data.assets}
                reports={data.reports}
                workOrders={data.workOrders}
                incidents={data.incidents}
                onSelect={setSelectedId}
              />
              <Card className="p-5">
                <h2 className="mb-4 text-sm font-semibold text-ink">{canEdit ? "Edit record" : "Record"}</h2>
                <AssetEditor key={selected.id + (selected.installYear ?? "")} asset={selected} canEdit={canEdit} />
              </Card>
            </>
          ) : (
            <Card>
              <EmptyState title="Select an asset" description="Its properties, connections, exposure and maintenance status appear here." />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
