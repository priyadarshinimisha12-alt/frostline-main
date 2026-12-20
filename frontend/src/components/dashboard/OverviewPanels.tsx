"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { DiagnosisResult, Incident, Report, WorkOrder } from "@/types";
import { Badge, Card, EmptyState, ErrorState, SectionHeading, SkeletonRows, Tone } from "@/components/common/ui";
import { EVIDENCE_LABEL, REPORT_STATUS_LABEL, SYMPTOM_LABEL, WORK_STATUS_LABEL, formatDateTime } from "@/utils/format";
import type { AnalysisSource } from "@/services/diagnosisService";

const STATUS_TONE: Record<Report["status"], Tone> = {
  pending: "warning",
  verified: "stable",
  rejected: "neutral",
};

const EVIDENCE_TONE: Record<"low" | "medium" | "high", Tone> = {
  low: "neutral",
  medium: "warning",
  high: "critical",
};

export function RecentReportsCard({ reports }: { reports: Report[] }) {
  const items = reports.slice(0, 6);
  return (
    <Card className="flex flex-col">
      <div className="p-5 pb-3">
        <SectionHeading
          title="Recent reports"
          description="Latest household submissions in the active dataset"
          actions={<Link href="/reports" className="text-sm font-medium text-navy hover:underline">All reports</Link>}
        />
      </div>
      {items.length === 0 ? (
        <EmptyState title="No reports yet" description="Household reports will appear here as residents submit them." />
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {items.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-ice-mist/35">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">
                  <span className="font-mono text-xs text-navy">{r.householdId}</span> · {SYMPTOM_LABEL[r.symptom]}
                </p>
                <p className="font-mono text-[11px] text-muted">
                  {r.id} · {formatDateTime(r.submittedAt)}
                </p>
              </div>
              <Badge tone={STATUS_TONE[r.status]}>{REPORT_STATUS_LABEL[r.status]}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function IncidentsCard({ incidents }: { incidents: Incident[] }) {
  const open = incidents.filter((i) => i.status === "open");
  return (
    <Card className="flex flex-col">
      <div className="p-5 pb-3">
        <SectionHeading title="Active incidents" description="Incidents awaiting diagnosis or repair" />
      </div>
      {open.length === 0 ? (
        <EmptyState title="No active incidents" description="The network is currently free of open incidents." />
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {open.map((i) => (
            <li key={i.id} className="px-5 py-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium text-ink">{i.title}</p>
                <Badge tone={i.origin === "simulation" ? "warning" : "navy"}>{i.origin === "simulation" ? "Simulated" : i.id}</Badge>
              </div>
              <p className="mt-1 text-xs text-muted">{i.summary}</p>
              <p className="mt-1 text-xs text-muted">Opened {formatDateTime(i.createdAt)}</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export function CandidatesCard({
  result,
  source,
  loading,
  error,
  onRetry,
}: {
  result: DiagnosisResult | null;
  source: AnalysisSource | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  return (
    <Card className="flex flex-col">
      <div className="p-5 pb-3">
        <SectionHeading
          title="Top-ranked probable fault candidates"
          description="Relative ranking for field inspection, not a probability"
          actions={<Link href="/diagnosis" className="text-sm font-medium text-navy hover:underline">Open diagnosis</Link>}
        />
      </div>
      <div className="border-t border-line">
        {error ? (
          <div className="p-5">
            <ErrorState title="Analysis could not run" message={error} onRetry={onRetry} />
          </div>
        ) : loading && !result ? (
          <SkeletonRows rows={3} />
        ) : !result || result.candidates.length === 0 ? (
          <EmptyState
            title={result?.status === "no_fault_indicated" ? "No fault indicated" : "No ranked candidates"}
            description={result?.message ?? "Run an analysis from the diagnosis page."}
          />
        ) : (
          <ol className="divide-y divide-line">
            {result.candidates.map((c) => (
              <li key={c.segmentId} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">
                    <span className="tabular-nums text-muted">#{c.rank}</span> · {c.segmentId}
                  </p>
                  <p className="text-xs text-muted">
                    {c.affectedDownstream.length} affected of {c.downstreamCount} downstream · score {c.score.toFixed(2)}
                  </p>
                </div>
                <Badge tone={EVIDENCE_TONE[c.evidence]}>{EVIDENCE_LABEL[c.evidence]}</Badge>
              </li>
            ))}
          </ol>
        )}
      </div>
      {source && result && (
        <p className="border-t border-line px-5 py-3 text-xs text-muted">
          {source === "live"
            ? "Live analysis service."
            : "Demonstration mode. Results are computed from the demonstration dataset, not live sensors."}
          <ArrowRight className="ml-1 inline h-3 w-3" aria-hidden="true" />
        </p>
      )}
    </Card>
  );
}

export function MaintenanceCard({ workOrders }: { workOrders: WorkOrder[] }) {
  const events = workOrders
    .flatMap((w) => w.activity.map((a) => ({ ...a, wo: w.id })))
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
    .slice(0, 6);
  return (
    <Card className="flex flex-col">
      <div className="p-5 pb-3">
        <SectionHeading
          title="Recent maintenance activity"
          description={`Work orders: ${workOrders.filter((w) => w.status !== "resolved").length} open · ${workOrders.filter((w) => w.status === "resolved").length} resolved`}
          actions={<Link href="/work-orders" className="text-sm font-medium text-navy hover:underline">Work orders</Link>}
        />
      </div>
      {events.length === 0 ? (
        <EmptyState title="No maintenance activity" />
      ) : (
        <ul className="divide-y divide-line border-t border-line">
          {events.map((e, i) => (
            <li key={`${e.wo}-${i}`} className="px-5 py-3">
              <p className="text-sm text-ink">{e.text}</p>
              <p className="mt-0.5 text-xs text-muted">
                {e.wo} · {formatDateTime(e.at)}
              </p>
            </li>
          ))}
        </ul>
      )}
      <p className="sr-only">Statuses: {Object.values(WORK_STATUS_LABEL).join(", ")}</p>
    </Card>
  );
}
