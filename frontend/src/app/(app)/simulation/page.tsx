"use client";

import Link from "next/link";
import { useState } from "react";
import { CircleCheck, CircleAlert, FlaskConical, Play, Square } from "lucide-react";
import { useData } from "@/context/DataContext";
import { useUi } from "@/context/UiContext";
import { useDiagnosis } from "@/hooks/useDiagnosis";
import { Badge, Button, Card, ErrorState, Notice, PageHeader, SectionHeading, Skeleton, cx } from "@/components/common/ui";
import HydraulicLab from "@/components/simulation/HydraulicLab";
import { SCENARIOS } from "@/data/scenarios";
import { errorMessage } from "@/services/api";
import { EVIDENCE_LABEL, formatDateTime } from "@/utils/format";
import type { ScenarioDef } from "@/types";

export default function SimulationPage() {
  const data = useData();
  const { toast } = useUi();
  const diagnosis = useDiagnosis();
  const [pending, setPending] = useState<string | null>(null);
  const active = data.scenario;
  const householdCount = data.assets.filter((a) => a.type === "household").length;
  const counts = {
    junctions: data.assets.filter((a) => a.type === "junction").length,
    valves: data.assets.filter((a) => a.type === "valve").length,
    pipelines: data.assets.filter((a) => a.type === "pipeline").length,
  };
  const top = diagnosis.result?.candidates[0];

  const activate = async (scenario: ScenarioDef) => {
    setPending(scenario.id);
    try {
      await data.activateScenario(scenario.id);
      toast(`${scenario.title} activated. Simulated reports are now in use.`, "info");
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setPending(null);
    }
  };

  const end = async () => {
    setPending("end");
    try {
      await data.deactivateScenario();
      toast("Simulation ended. Village records are shown again.", "success");
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setPending(null);
    }
  };

  if (data.status === "error") {
    return <ErrorState title="Simulation could not be loaded" message={data.error ?? ""} onRetry={() => void data.reload()} />;
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Demonstration"
        title="Simulation"
        description="Test FROSTLINE with predefined disruption scenarios for the fictional village Himadri-01. Each scenario is deterministic: it produces the same simulated reports and the same ranking every time."
        actions={active ? <Button onClick={() => void end()} disabled={pending !== null} icon={<Square className="h-3.5 w-3.5" />}>End simulation</Button> : undefined}
      />

      <Notice tone="info" title="Simulated data is always labelled">
        Scenario reports are marked SIMULATED. They replace the village dataset only while a scenario is active, and genuine resident reports are never mixed into a simulated analysis.
      </Notice>

      <Card className="grid grid-cols-2 gap-px overflow-hidden bg-line md:grid-cols-5">
        {[
          { label: "Village", value: data.village.name },
          { label: "Households", value: householdCount },
          { label: "Branches", value: data.village.branches },
          { label: "Junctions & valves", value: `${counts.junctions} · ${counts.valves}` },
          { label: "Pipeline segments", value: counts.pipelines },
        ].map((s) => (
          <div key={s.label} className="bg-surface p-4">
            <p className="text-xs text-muted">{s.label}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-ink">{s.value}</p>
          </div>
        ))}
      </Card>

      <HydraulicLab />

      <div className="border-t border-line pt-8">
        <Notice tone="info" title="Report-Based Fault Diagnosis Simulator (separate from hydraulic simulation)">
          The predefined scenarios below generate synthetic <strong>SIMULATED household reports</strong> for the deterministic fault-localisation engine. They replace the village report dataset while active and are independent of the WNTR/EPANET hydraulic simulation above.
        </Notice>
      </div>

      {active && (
        <Notice tone="warning" title={`SIMULATED · Active scenario: ${active.title}`}>
          The dashboard, reports, diagnosis and work-order views now show this scenario&apos;s simulated reports.
        </Notice>
      )}

      <section aria-labelledby="scenario-heading" className="space-y-4">
        <SectionHeading id="scenario-heading" title="Predefined scenarios" description="Activate a scenario to load its simulated reports and run the fault analysis." />
        <div data-tour="scenario-list" className="grid gap-4 md:grid-cols-2">
          {SCENARIOS.map((s) => {
            const isActive = active?.id === s.id;
            const reportCount = s.baseline === "normal" ? householdCount : Object.keys(s.overrides).length;
            return (
              <Card key={s.id} className={cx("flex flex-col p-5", isActive && "border-navy")}>
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-base font-semibold text-ink">{s.title}</h3>
                  {isActive ? <Badge tone="navy">Active</Badge> : <Badge tone="neutral">Simulated</Badge>}
                </div>
                <p className="mt-2 text-sm text-muted">{s.summary}</p>
                <dl className="mt-4 space-y-2 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-muted">Simulated reports</dt><dd className="tabular-nums text-ink">{reportCount}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted">Expected outcome</dt><dd className="text-right text-ink">{s.expectedTopSegment ? `${s.expectedTopSegment} · ${s.expectedEvidence} evidence` : "No fault indicated"}</dd></div>
                </dl>
                <p className="mt-3 text-xs text-muted">{s.expectedOutcome}</p>
                <div className="mt-auto pt-5">
                  <Button
                    variant={isActive ? "secondary" : "primary"}
                    onClick={() => void activate(s)}
                    disabled={pending !== null}
                    icon={isActive ? <CircleCheck className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                    className="w-full sm:w-auto"
                  >
                    {isActive ? "Re-run scenario" : "Activate scenario"}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="sim-results" className="space-y-4">
        <SectionHeading
          id="sim-results"
          title="Resulting pipeline rankings"
          description={active ? `Analysis of the simulated reports from ${active.title}` : "Activate a scenario to see its ranking"}
          actions={
            active ? (
              <Button size="sm" onClick={() => void diagnosis.run()} disabled={diagnosis.loading}>
                {diagnosis.loading ? "Analysing…" : "Run fault analysis"}
              </Button>
            ) : undefined
          }
        />

        {!active ? (
          <Card className="p-6 text-sm text-muted">No scenario is active. The village dataset is shown across the application.</Card>
        ) : diagnosis.error ? (
          <ErrorState title="Analysis could not run" message={diagnosis.error} onRetry={() => void diagnosis.run()} />
        ) : !diagnosis.result ? (
          <Skeleton className="h-40 w-full rounded-lg" />
        ) : (
          <Card className="space-y-5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-ink">{diagnosis.result.message}</p>
              <p className="text-xs text-muted">Run {formatDateTime(diagnosis.ranAt ?? diagnosis.result.generatedAt)}</p>
            </div>

            {active.expectedTopSegment !== null && (
              <div className="flex flex-wrap items-center gap-2 rounded-md bg-canvas px-4 py-3 text-sm">
                {top?.segmentId === active.expectedTopSegment && top.evidence === active.expectedEvidence ? (
                  <>
                    <CircleCheck className="h-4 w-4 text-stable" aria-hidden="true" />
                    <span className="text-ink">Matches the documented outcome: {active.expectedTopSegment} ranked first with {active.expectedEvidence} evidence.</span>
                  </>
                ) : (
                  <>
                    <CircleAlert className="h-4 w-4 text-amber-ink" aria-hidden="true" />
                    <span className="text-ink">
                      Expected {active.expectedTopSegment} ({active.expectedEvidence} evidence). Engine returned {top ? `${top.segmentId} (${EVIDENCE_LABEL[top.evidence]})` : "no candidate"}.
                    </span>
                  </>
                )}
              </div>
            )}

            {diagnosis.result.candidates.length > 0 ? (
              <ol className="divide-y divide-line">
                {diagnosis.result.candidates.map((c) => (
                  <li key={c.segmentId} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="flex items-center gap-3">
                      <FlaskConical className="h-4 w-4 text-muted" aria-hidden="true" />
                      <div>
                        <p className="font-mono text-sm font-medium text-ink">#{c.rank} · {c.segmentId}</p>
                        <p className="text-xs text-muted">
                          {c.affectedDownstream.length} affected of {c.downstreamCount} downstream · score {c.score.toFixed(2)} (relative)
                        </p>
                      </div>
                    </div>
                    <Badge tone={c.evidence === "high" ? "critical" : c.evidence === "medium" ? "warning" : "neutral"}>{EVIDENCE_LABEL[c.evidence]}</Badge>
                  </li>
                ))}
              </ol>
            ) : null}

            <div className="flex justify-end">
              <Link href="/diagnosis" className="text-sm font-medium text-navy hover:underline">Open full diagnosis view</Link>
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}
