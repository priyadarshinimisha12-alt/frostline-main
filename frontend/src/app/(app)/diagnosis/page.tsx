"use client";

import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, CircleAlert, MapPin, Play, RotateCcw } from "lucide-react";
import { useData } from "@/context/DataContext";
import { useDiagnosis } from "@/hooks/useDiagnosis";
import { Badge, Button, Card, EmptyState, ErrorState, Notice, PageHeader, SectionHeading, Skeleton, Tone, cx } from "@/components/common/ui";
import { deriveHouseholdStates, deriveSegmentStates } from "@/utils/network";
import { ASSET_TYPE_LABELS } from "@/data/himadri";
import { EVIDENCE_LABEL, formatDateTime, pluralize } from "@/utils/format";
import type { AssetType, DiagnosisCandidate } from "@/types";
import type { AnalysisSource } from "@/services/diagnosisService";

const NetworkMap = dynamic(() => import("@/components/maps/NetworkMap"), {
  ssr: false,
  loading: () => <Skeleton className="h-[380px] w-full rounded-lg" />,
});
const MapLegend = dynamic(() => import("@/components/maps/NetworkMap").then((m) => m.MapLegend), { ssr: false });

const MAP_TYPES: AssetType[] = ["source", "reservoir", "junction", "valve", "household", "pipeline"];
const EVIDENCE_TONE: Record<DiagnosisCandidate["evidence"], Tone> = { low: "neutral", medium: "warning", high: "critical" };

const SOURCE_NOTICE: Record<AnalysisSource, { title: string; body: string }> = {
  live: {
    title: "Live analysis service",
    body: "Results were produced by the FROSTLINE analysis service.",
  },
  "server-demonstration": {
    title: "Demonstration mode",
    body: "The Python analysis service is not connected to this environment. The FROSTLINE demonstration engine ran on the application server against the Himadri-01 dataset. Results are not live infrastructure measurements.",
  },
  "browser-demonstration": {
    title: "Demonstration mode · analysis service unavailable",
    body: "The analysis endpoint could not be reached, so the same demonstration engine ran in your browser against the Himadri-01 dataset. Results are not live infrastructure measurements.",
  },
};

function CandidateCard({ candidate, focused, onFocus }: { candidate: DiagnosisCandidate; focused: boolean; onFocus: () => void }) {
  const [open, setOpen] = useState(false);
  const c = candidate;
  return (
    <article
      aria-labelledby={`cand-${c.rank}`}
      className={cx("rounded-lg border bg-surface p-5", focused ? "border-navy" : "border-line")}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-navy text-sm font-semibold text-white" aria-hidden="true">
            {c.rank}
          </span>
          <div>
            <h3 id={`cand-${c.rank}`} className="font-mono text-base font-semibold text-ink">
              {c.segmentId}
            </h3>
            <p className="text-sm text-muted">
              {c.from} → {c.to}
              {c.branch ? ` · Branch ${c.branch}` : " · Trunk main"}
            </p>
          </div>
        </div>
        <Badge tone={EVIDENCE_TONE[c.evidence]}>{EVIDENCE_LABEL[c.evidence]}</Badge>
      </div>

      <dl className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs font-medium uppercase tracking-[0.06em] text-muted">Ranking position</dt>
          <dd className="mt-1 text-sm text-ink">
            {c.rank} of the top candidates ·{" "}
            <span className="tabular-nums">score {c.score.toFixed(2)}</span>
            <span className="block text-xs text-muted">Relative ordering only. Not a probability.</span>
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-[0.06em] text-muted">Affected downstream households</dt>
          <dd className="mt-1 flex flex-wrap gap-1">
            {c.affectedDownstream.map((h) => (
              <span key={h} className="rounded border border-line px-1.5 py-0.5 font-mono text-xs text-ink">{h}</span>
            ))}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-[0.06em] text-muted">Confirmed normal households</dt>
          <dd className="mt-1 text-sm text-ink">
            {c.normalDownstream.length === 0 ? "None downstream" : c.normalDownstream.join(", ")}
            {c.unknownDownstream.length > 0 && (
              <span className="block text-xs text-muted">{pluralize(c.unknownDownstream.length, "downstream household")} without a verified report</span>
            )}
          </dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-[0.06em] text-muted">Recorded exposure factors</dt>
          <dd className="mt-1 text-sm text-ink">
            Index {c.exposure.index}/100 · {c.exposure.class}
            <span className="block text-xs text-muted">
              {c.exposure.factors.filter((f) => f.points > 0).map((f) => f.value).join("; ") || "No exposure points recorded"}
            </span>
          </dd>
        </div>
      </dl>

      <section aria-labelledby={`ev-${c.rank}`} className="mt-5 border-t border-line pt-4">
        <h4 id={`ev-${c.rank}`} className="text-xs font-medium uppercase tracking-[0.06em] text-muted">Supporting evidence</h4>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink">
          {c.reasons.slice(0, 2).map((r) => <li key={r}>{r}</li>)}
        </ul>
      </section>

      <section className="mt-4 rounded-md bg-canvas p-3">
        <h4 className="text-xs font-medium uppercase tracking-[0.06em] text-muted">Recommended field inspection</h4>
        <p className="mt-1 text-sm text-ink">{c.recommendation}</p>
      </section>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`why-${c.rank}`}
          onClick={() => setOpen((o) => !o)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-navy hover:underline"
        >
          Why was this pipeline selected?
          <ChevronDown className={cx("h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
        </button>
        <Button size="sm" variant={focused ? "primary" : "secondary"} onClick={onFocus} icon={<MapPin className="h-3.5 w-3.5" />}>
          {focused ? "Shown on map" : "Show on map"}
        </Button>
      </div>

      {open && (
        <div id={`why-${c.rank}`} className="mt-4 space-y-3 border-t border-line pt-4 text-sm text-ink">
          <p className="text-muted">Every statement below is generated from the engine&apos;s measurements for this analysis window.</p>
          <ol className="list-decimal space-y-2 pl-5">
            {c.reasons.map((r) => <li key={r}>{r}</li>)}
          </ol>
          <p className="text-xs text-muted">
            Equivalent segments serving the same households: {c.equivalentSegments.length ? c.equivalentSegments.join(", ") : "none"}.
          </p>
        </div>
      )}
    </article>
  );
}

export default function DiagnosisPage() {
  const data = useData();
  const diagnosis = useDiagnosis();
  const [focusId, setFocusId] = useState<string | null>(null);
  const result = diagnosis.result;
  const candidates = result?.candidates ?? [];

  const householdIds = useMemo(() => data.assets.filter((a) => a.type === "household").map((a) => a.id), [data.assets]);
  const householdStates = useMemo(() => deriveHouseholdStates(data.reports, householdIds), [data.reports, householdIds]);
  const segmentStates = useMemo(
    () => deriveSegmentStates(data.workOrders.filter((w) => w.status !== "resolved"), candidates),
    [data.workOrders, candidates],
  );
  const incident = data.incidents.find((i) => i.status === "open") ?? null;
  const isSim = data.dataset === "simulation" && data.scenario;

  if (data.status === "error") {
    return <ErrorState title="Diagnosis data could not be loaded" message={data.error ?? ""} onRetry={() => void data.reload()} />;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Himadri-01 · Fault localisation"
        title="Fault Diagnosis"
        description="Ranks pipe segments by how well verified household reports fit a single failure location. FROSTLINE never detects frozen pipes; every candidate requires field inspection."
        actions={
          <Button
            variant="primary"
            data-tour="run-analysis"
            onClick={() => void diagnosis.run()}
            disabled={diagnosis.loading || data.status !== "ready"}
            icon={diagnosis.loading ? <RotateCcw className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          >
            {diagnosis.loading ? "Analysing…" : "Run Analysis"}
          </Button>
        }
      />

      {diagnosis.source && diagnosis.source !== "live" && (
        <Notice tone="warning" title={SOURCE_NOTICE[diagnosis.source].title}>
          {SOURCE_NOTICE[diagnosis.source].body}
        </Notice>
      )}
      {isSim && (
        <Notice tone="warning" title={`SIMULATED · ${data.scenario?.title}`}>
          This analysis uses simulated reports only. <Link href="/simulation" className="font-medium text-navy underline underline-offset-2">Change scenario</Link>
        </Notice>
      )}

      <section aria-labelledby="incident-heading">
        <Card className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted">Current incident</p>
              <h2 id="incident-heading" className="mt-1 text-base font-semibold text-ink">
                {incident ? `${incident.id} · ${incident.title}` : "No open incident"}
              </h2>
              <p className="mt-1 text-sm text-muted">{incident?.summary ?? "The village has no open incident in the active dataset."}</p>
            </div>
            <Badge tone={result ? "navy" : "neutral"}>{result ? `Analysis run ${formatDateTime(diagnosis.ranAt ?? result.generatedAt)}` : "Not yet analysed"}</Badge>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-line pt-5 md:grid-cols-4">
            <div>
              <dt className="text-xs text-muted">Affected households</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-ink">{result?.summary.affectedHouseholds ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Verified reports</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-ink">{result?.summary.verifiedReports ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Normal-flow reports</dt>
              <dd className="mt-1 text-xl font-semibold tabular-nums text-ink">{result?.summary.normalFlowReports ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted">Analysis window</dt>
              <dd className="mt-1 text-sm font-medium text-ink">
                {result ? `${formatDateTime(result.window.from)} – ${formatDateTime(result.window.to)}` : "—"}
              </dd>
            </div>
          </dl>
        </Card>
      </section>

      <section aria-labelledby="diagnosis-results" className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <div className="min-w-0 space-y-3">
          <SectionHeading id="diagnosis-results" title="Candidate map" description="Top-ranked segments are highlighted in muted copper. Select a candidate to focus it." />
          <div className="overflow-hidden rounded-lg border border-line bg-ice-mist/35 p-3">
            {data.status === "loading" || !result ? (
              <Skeleton className="h-[380px] w-full rounded-lg" />
            ) : (
              <NetworkMap
                assets={data.assets}
                visibleTypes={MAP_TYPES}
                visibleBranches={[]}
                householdStates={householdStates}
                segmentStates={segmentStates}
                exposureClasses={{}}
                mode="network"
                selectedId={focusId}
                onSelect={setFocusId}
                focusId={null}
                height={380}
                ariaLabel="Candidate fault segments map"
              />
            )}
          </div>
          <MapLegend mode="network" />
          <p className="text-xs text-muted">Asset types on map: {MAP_TYPES.map((t) => ASSET_TYPE_LABELS[t]).join(", ")}.</p>
        </div>

        <section data-tour="evidence-panel" aria-labelledby="evidence-heading" className="min-w-0 space-y-4">
          <SectionHeading
            id="evidence-heading"
            title="Ranked probable fault locations"
            description={result ? `Top ${Math.min(3, candidates.length)} of ${candidates.length} candidate segments` : "Run an analysis to rank candidates"}
          />

          {diagnosis.error && <ErrorState title="Analysis could not run" message={diagnosis.error} onRetry={() => void diagnosis.run()} />}

          {!result && diagnosis.loading && <Skeleton className="h-64 w-full rounded-lg" />}

          {result && (
            <Notice tone={result.status === "ranked" && candidates[0]?.evidence !== "low" ? "info" : "warning"} title={statusTitle(result.status)}>
              {result.message}
            </Notice>
          )}

          {result?.status === "ranked" && candidates.map((c) => (
            <CandidateCard key={c.segmentId} candidate={c} focused={focusId === c.segmentId} onFocus={() => setFocusId(c.segmentId)} />
          ))}

          {result && result.status !== "ranked" && (
            <Card>
              <EmptyState
                icon={<CircleAlert className="h-4 w-4" />}
                title={result.status === "no_fault_indicated" ? "No fault indicated" : "Insufficient evidence"}
                description="No pipeline location is ranked, so no field inspection is recommended on this evidence alone. New verified reports will update the analysis."
                action={<Link href="/reports" className="text-sm font-medium text-navy hover:underline">Review reports</Link>}
              />
            </Card>
          )}
        </section>
      </section>

      <details className="rounded-lg border border-line bg-surface p-5 text-sm">
        <summary className="cursor-pointer font-medium text-ink">How FROSTLINE ranks segments</summary>
        <div className="mt-3 space-y-2 text-muted">
          <p>
            For each pipe segment, the engine counts the verified households downstream of it. A score of 0.5 × share of affected households explained, plus 0.3 × share of downstream households that are affected, plus 0.2 × absence of contrary normal-flow reports, orders the candidates. The score is relative and is not a probability.
          </p>
          <p>
            Evidence strength is high when the segment explains at least three quarters of affected households with no contrary reports. It is medium when at least half are explained with few contrary reports, and low otherwise. Recorded exposure is shown for inspection planning and only orders segments that serve identical households.
          </p>
          <p>At least two verified affected households are needed before any segment is ranked.</p>
        </div>
      </details>

      <p className="text-xs text-muted">
        Households analysed: {data.village.households}. Evidence labels: {Object.values(EVIDENCE_LABEL).join(" · ")}.{" "}
        {result && `Engine ${result.engine.name} v${result.engine.version} (${result.engine.mode}).`}
      </p>
    </div>
  );
}

function statusTitle(status: string) {
  if (status === "ranked") return "Ranked candidates";
  if (status === "no_fault_indicated") return "No fault indicated";
  return "Insufficient evidence";
}
