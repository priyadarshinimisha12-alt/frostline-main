"use client";

import { useState } from "react";
import { CircleCheck, CircleAlert, Clock3, Megaphone, Plus, House } from "lucide-react";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { Badge, Button, Card, EmptyState, Modal, Notice, SectionHeading, Skeleton, cx } from "@/components/common/ui";
import ReportIssueForm from "@/components/resident/ReportIssueForm";
import { BRANCH_NAMES, RESIDENT_HOUSEHOLD_ID } from "@/data/himadri";
import { SYMPTOM_LABEL, formatDate, formatDateTime } from "@/utils/format";
import type { Report } from "@/types";

const RESIDENT_STATUS: Record<Report["status"], { label: string; tone: "warning" | "stable" | "neutral"; text: string }> = {
  pending: { label: "Waiting for review", tone: "warning", text: "The water committee will check this report." },
  verified: { label: "Confirmed by our team", tone: "stable", text: "Thank you. Our team has confirmed this report." },
  rejected: { label: "Not confirmed", tone: "neutral", text: "We could not confirm this report. You can send a new one if the problem continues." },
};

export default function ResidentPage() {
  const data = useData();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const householdId = user?.householdId ?? RESIDENT_HOUSEHOLD_ID;
  const branch = householdId.split("-")[1].charAt(0);
  const mine = data.villageReports.filter((r) => r.householdId === householdId);
  const latest = mine[0];

  const supplyMessage = (() => {
    if (!latest) return { icon: CircleCheck, tone: "text-stable", title: "No problems reported", text: "Your water supply has no open reports." };
    if (latest.status === "pending") return { icon: Clock3, tone: "text-amber-ink", title: "A report is being checked", text: `You reported a problem on ${formatDate(latest.submittedAt)}. We are looking at it.` };
    if (latest.status === "verified" && latest.symptom !== "normal_flow") return { icon: CircleAlert, tone: "text-critical", title: "A problem was confirmed", text: "Our team knows about a problem in your area and is working on it." };
    return { icon: CircleCheck, tone: "text-stable", title: "Water is flowing normally", text: "Your latest report shows normal supply." };
  })();
  const StatusIcon = supplyMessage.icon;

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-muted">Himadri-01</p>
        <h1 className="text-2xl font-semibold tracking-tight text-ink md:text-[28px]">Hello, {user?.name.split(" ")[0] ?? "there"}</h1>
        <p className="text-sm text-muted">Check your water supply and tell the team if something is wrong.</p>
      </header>

      <section aria-labelledby="status-heading" className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Card data-tour="household-card" className="flex items-center gap-4 p-5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-navy/[0.07] text-navy" aria-hidden="true">
            <House className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs uppercase tracking-[0.06em] text-muted">Your household</p>
            <p className="font-mono text-xl font-semibold text-ink">{householdId}</p>
            <p className="text-sm text-muted">Branch {branch} · {BRANCH_NAMES[branch]}</p>
          </div>
        </Card>

        <Card className="flex flex-col justify-between gap-4 p-5">
          <div className="flex items-start gap-3">
            <StatusIcon className={cx("mt-0.5 h-5 w-5 shrink-0", supplyMessage.tone)} aria-hidden="true" />
            <div>
              <h2 id="status-heading" className="text-base font-semibold text-ink">Current water supply: {supplyMessage.title.toLowerCase()}</h2>
              <p className="mt-1 text-sm text-muted">{supplyMessage.text}</p>
            </div>
          </div>
          <Button data-tour="report-button" variant="primary" onClick={() => setOpen(true)} icon={<Plus className="h-4 w-4" />} className="w-full sm:w-auto">
            Report an Issue
          </Button>
        </Card>
      </section>

      <section aria-labelledby="my-reports-heading" data-tour="my-reports" className="space-y-4">
        <SectionHeading id="my-reports-heading" title="My reports" description="Every report you have sent from this household" />
        {data.status === "loading" ? (
          <Skeleton className="h-24 w-full rounded-lg" />
        ) : mine.length === 0 ? (
          <Card>
            <EmptyState title="You have not sent any reports" description="If your water is missing, weak or leaking, tap Report an Issue." />
          </Card>
        ) : (
          <ul className="space-y-3">
            {mine.map((r) => (
              <li key={r.id}>
                <Card className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-ink">{SYMPTOM_LABEL[r.symptom]}</p>
                      <p className="text-xs text-muted">Sent {formatDateTime(r.submittedAt)} · Reference {r.id}</p>
                    </div>
                    <Badge tone={RESIDENT_STATUS[r.status].tone}>{RESIDENT_STATUS[r.status].label}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-muted">{RESIDENT_STATUS[r.status].text}</p>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="updates-heading" data-tour="service-updates" className="space-y-4">
        <SectionHeading id="updates-heading" title="Village service updates" description="Announcements from the water committee" />
        <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
          {data.bulletins.map((b) => (
            <li key={b.id} className="flex gap-4 p-4">
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
              <div>
                <p className="text-sm font-medium text-ink">{b.title}</p>
                <p className="mt-1 text-sm text-muted">{b.body}</p>
                <p className="mt-1 text-xs text-muted">{formatDate(b.date)}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <Notice tone="info">
        Your report helps the team find where the problem is. You do not need to know where the pipe is.
      </Notice>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Report an issue"
        description="Tell us what you are seeing. It takes about a minute."
        size="lg"
      >
        <ReportIssueForm registeredHousehold={householdId} onDone={() => setOpen(false)} />
      </Modal>
    </div>
  );
}
