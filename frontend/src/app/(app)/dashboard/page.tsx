"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import { Activity, Droplets, House, Wrench } from "lucide-react";
import { useData } from "@/context/DataContext";
import { useDiagnosis } from "@/hooks/useDiagnosis";
import { Card, ErrorState, Notice, PageHeader, Skeleton, StatTile } from "@/components/common/ui";
import AssetInspector from "@/components/maps/AssetInspector";
import { RecentReportsCard, IncidentsCard, CandidatesCard, MaintenanceCard } from "@/components/dashboard/OverviewPanels";
import { deriveHouseholdStates, deriveSegmentStates } from "@/utils/network";
import { pluralize } from "@/utils/format";
import type { AssetType } from "@/types";

const NetworkMap = dynamic(() => import("@/components/maps/NetworkMap"), {
  ssr: false,
  loading: () => <Skeleton className="h-[460px] w-full rounded-lg" />,
});
const MapLegend = dynamic(() => import("@/components/maps/NetworkMap").then((m) => m.MapLegend), { ssr: false });

const DASHBOARD_TYPES: AssetType[] = ["source", "reservoir", "junction", "valve", "household", "pipeline"];

export default function DashboardPage() {
  const data = useData();
  const diagnosis = useDiagnosis();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const householdIds = useMemo(() => data.assets.filter((a) => a.type === "household").map((a) => a.id), [data.assets]);
  const householdStates = useMemo(() => deriveHouseholdStates(data.reports, householdIds), [data.reports, householdIds]);
  const segmentStates = useMemo(
    () => deriveSegmentStates(data.workOrders, diagnosis.result?.candidates ?? []),
    [data.workOrders, diagnosis.result],
  );

  const affected = Object.values(householdStates).filter((s) => s === "affected").length;
  const openIncidents = data.incidents.filter((i) => i.status === "open").length;
  const openOrders = data.workOrders.filter((w) => w.status !== "resolved").length;
  const selected = data.assets.find((a) => a.id === selectedId) ?? null;
  const loading = data.status === "loading";
  const isSim = data.dataset === "simulation" && data.scenario;

  if (data.status === "error") {
    return <ErrorState title="Village data could not be loaded" message={data.error ?? "Please try again."} onRetry={() => void data.reload()} />;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={`${data.village.name} · Operator dashboard`}
        title="Operations overview"
        description={
          isSim
            ? "Figures and the map reflect the active simulation. Village records are hidden until the simulation is ended."
            : "Winter network status from verified village records. Select any asset on the map for its properties and maintenance status."
        }
        actions={
          <Link
            href="/diagnosis"
            className="inline-flex h-10 items-center gap-2 rounded-md border border-ink bg-ink px-4 text-sm font-medium text-canvas transition-colors hover:border-ink-hover hover:bg-ink-hover"
          >
            Run fault analysis
          </Link>
        }
      />

      {isSim && (
        <Notice tone="warning" title={`SIMULATED · ${data.scenario?.title}`}>
          Simulated reports are active. They are labelled throughout the application and are never combined with village records.{" "}
          <Link href="/simulation" className="font-medium text-navy underline underline-offset-2">Manage simulation</Link>
        </Notice>
      )}

      <section
        data-tour="stat-cards"
        aria-label="Summary statistics"
        className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line xl:grid-cols-4"
      >
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[108px] w-full rounded-none bg-surface" />)
        ) : (
          <>
            <StatTile borderless label="Total households" value={data.village.households} hint={`${data.village.branches} distribution branches`} icon={<House className="h-4 w-4" />} tone="navy" />
            <StatTile borderless label="Affected households" value={affected} hint="Latest verified report shows a supply problem" icon={<Droplets className="h-4 w-4" />} tone="critical" />
            <StatTile borderless label="Active incidents" value={openIncidents} hint="Open incidents in the active dataset" icon={<Activity className="h-4 w-4" />} tone="warning" />
            <StatTile borderless label="Open work orders" value={openOrders} hint="Not yet resolved" icon={<Wrench className="h-4 w-4" />} tone="ice" />
          </>
        )}
      </section>

      <section aria-labelledby="map-heading" className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_348px]">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-ice-mist/45 px-5 py-3.5">
            <div>
              <h2 id="map-heading" className="text-[15px] font-semibold text-navy">Village network</h2>
              <p className="text-xs text-muted">Source, reservoir, junctions, valves, households and pipe segments</p>
            </div>
            <Link href="/network" className="text-xs font-semibold text-navy transition-colors hover:text-copper-ink hover:underline">
              Open full network →
            </Link>
          </div>
          <div data-tour="network-map" className="p-3 sm:p-4">
            {loading ? (
              <Skeleton className="h-[500px] w-full rounded-lg" />
            ) : (
              <NetworkMap
                assets={data.assets}
                visibleTypes={DASHBOARD_TYPES}
                visibleBranches={[]}
                householdStates={householdStates}
                segmentStates={segmentStates}
                exposureClasses={{}}
                mode="network"
                selectedId={selectedId}
                onSelect={setSelectedId}
                focusId={selectedId}
                height={500}
              />
            )}
          </div>
          <div className="border-t border-line bg-surface px-5 py-3.5">
            <MapLegend mode="network" />
          </div>
        </Card>

        <AssetInspector
          asset={selected}
          assets={data.assets}
          reports={data.reports}
          workOrders={data.workOrders}
          incidents={data.incidents}
          hydraulicResult={data.hydraulicResult}
          onSelect={setSelectedId}
        />
      </section>

      <section aria-label="Operational summaries" className="grid gap-6 lg:grid-cols-2">
        <RecentReportsCard reports={data.reports} />
        <IncidentsCard incidents={data.incidents} />
        <CandidatesCard
          result={diagnosis.result}
          source={diagnosis.source}
          loading={diagnosis.loading}
          error={diagnosis.error}
          onRetry={() => void diagnosis.run()}
        />
        <MaintenanceCard workOrders={data.workOrders} />
      </section>
    </div>
  );
}
