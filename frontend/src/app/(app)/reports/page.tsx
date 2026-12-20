"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, CircleCheck, Eye, Search, FileSearch } from "lucide-react";
import { useData } from "@/context/DataContext";
import { useUi } from "@/context/UiContext";
import { Badge, Button, Card, EmptyState, ErrorState, Field, IconButton, Modal, PageHeader, Skeleton, inputClass } from "@/components/common/ui";
import ReportDrawer from "@/components/reports/ReportDrawer";
import { BRANCH_NAMES } from "@/data/himadri";
import { errorMessage } from "@/services/api";
import { REPORT_STATUS_LABEL, SYMPTOM_LABEL, formatDateTime, toDateInput } from "@/utils/format";
import type { Report, ReportStatus, Symptom } from "@/types";

const STATUS_TONE: Record<ReportStatus, "warning" | "stable" | "neutral"> = {
  pending: "warning",
  verified: "stable",
  rejected: "neutral",
};

export default function ReportsPage() {
  const data = useData();
  const { toast } = useUi();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | ReportStatus>("all");
  const [symptom, setSymptom] = useState<"all" | Symptom>("all");
  const [household, setHousehold] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);

  const householdOptions = useMemo(
    () => Array.from(new Set(data.reports.map((r) => r.householdId))).sort(),
    [data.reports],
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.reports.filter((r) => {
      if (q && !r.id.toLowerCase().includes(q) && !r.householdId.toLowerCase().includes(q)) return false;
      if (status !== "all" && r.status !== status) return false;
      if (symptom !== "all" && r.symptom !== symptom) return false;
      if (household !== "all" && r.householdId !== household) return false;
      const day = toDateInput(r.submittedAt);
      if (from && day < from) return false;
      if (to && day > to) return false;
      return true;
    });
  }, [data.reports, query, status, symptom, household, from, to]);

  const openReport = data.reports.find((r) => r.id === openId) ?? null;
  const isSimulation = data.dataset === "simulation";
  const canAct = true;

  const verify = async (report: Report) => {
    setBusy(true);
    try {
      await data.setReportStatus(report.id, "verified");
      toast(`${report.id} verified and included in analysis.`, "success");
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    if (!rejecting) return;
    setBusy(true);
    try {
      await data.setReportStatus(rejecting.id, "rejected");
      toast(`${rejecting.id} rejected and excluded from analysis.`, "info");
      setRejecting(null);
    } catch (e) {
      toast(errorMessage(e), "error");
    } finally {
      setBusy(false);
    }
  };

  const clearFilters = () => {
    setQuery("");
    setStatus("all");
    setSymptom("all");
    setHousehold("all");
    setFrom("");
    setTo("");
  };

  const viewOnMap = (householdId: string) => {
    data.setFocusAssetId(householdId);
    router.push("/network");
  };

  const actionButtons = (r: Report) => {
    const simulated = r.origin === "simulation";
    const pending = r.status === "pending";
    return (
      <div className="flex items-center justify-end gap-1">
        <IconButton label={`View details for ${r.id}`} onClick={() => setOpenId(r.id)} icon={<Eye className="h-4 w-4" />} />
        <IconButton
          label={simulated ? `${r.id} is simulated and cannot be verified` : `Verify ${r.id}`}
          disabled={!pending || simulated || busy}
          onClick={() => void verify(r)}
          className="text-stable hover:text-navy"
          icon={<CircleCheck className="h-4 w-4" />}
        />
        <IconButton
          label={simulated ? `${r.id} is simulated and cannot be rejected` : `Reject ${r.id}`}
          disabled={!pending || simulated || busy}
          onClick={() => setRejecting(r)}
          className="hover:text-critical"
          icon={<Ban className="h-4 w-4" />}
        />
      </div>
    );
  };

  if (data.status === "error") {
    return <ErrorState title="Reports could not be loaded" message={data.error ?? ""} onRetry={() => void data.reload()} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Himadri-01 · Household reports"
        title="Reports"
        description={
          isSimulation
            ? `Showing SIMULATED reports from "${data.scenario?.title}". Village records are hidden while the simulation is active.`
            : "Household complaints as they arrive. Verify genuine reports so they count as evidence; reject invalid ones."
        }
      />

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1.4fr)_repeat(5,minmax(0,1fr))]">
          <label className="relative block">
            <span className="mb-1.5 block text-sm font-medium text-ink">Search</span>
            <Search className="pointer-events-none absolute left-3 top-[2.45rem] h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              type="search"
              className={`${inputClass} pl-9`}
              placeholder="Report ID or household"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <Field label="Report status" htmlFor="filter-status">
            <select id="filter-status" className={inputClass} value={status} onChange={(e) => setStatus(e.target.value as "all" | ReportStatus)}>
              <option value="all">All statuses</option>
              <option value="pending">Pending review</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>
          </Field>
          <Field label="Symptom" htmlFor="filter-symptom">
            <select id="filter-symptom" className={inputClass} value={symptom} onChange={(e) => setSymptom(e.target.value as "all" | Symptom)}>
              <option value="all">All symptoms</option>
              {(Object.keys(SYMPTOM_LABEL) as Symptom[]).map((s) => (
                <option key={s} value={s}>{SYMPTOM_LABEL[s]}</option>
              ))}
            </select>
          </Field>
          <Field label="Household" htmlFor="filter-household">
            <select id="filter-household" className={inputClass} value={household} onChange={(e) => setHousehold(e.target.value)}>
              <option value="all">All households</option>
              {householdOptions.map((h) => (
                <option key={h} value={h}>{h}</option>
              ))}
            </select>
          </Field>
          <Field label="From" htmlFor="filter-from">
            <input id="filter-from" type="date" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="To" htmlFor="filter-to">
            <input id="filter-to" type="date" className={inputClass} value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <span>{rows.length} of {data.reports.length} reports</span>
          <Button size="sm" variant="ghost" onClick={clearFilters}>Clear filters</Button>
        </div>
      </Card>

      {data.status === "loading" ? (
        <Card><div className="space-y-3 p-5">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}</div></Card>
      ) : rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<FileSearch className="h-4 w-4" />}
            title="No reports match these filters"
            description="Try a different symptom, status or date range."
            action={<Button size="sm" onClick={clearFilters}>Clear filters</Button>}
          />
        </Card>
      ) : (
        <>
          <Card className="hidden overflow-hidden md:block" >
            <div data-tour="reports-table" className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-sm">
                <thead className="border-b border-line bg-ice-mist/60 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3">Report ID</th>
                    <th scope="col" className="px-4 py-3">Household</th>
                    <th scope="col" className="px-4 py-3">Network branch</th>
                    <th scope="col" className="px-4 py-3">Reported symptom</th>
                    <th scope="col" className="px-4 py-3">Submitted</th>
                    <th scope="col" className="px-4 py-3">Verification</th>
                    <th scope="col" className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {rows.map((r) => (
                    <tr key={r.id} className="transition-colors hover:bg-ice-mist/35">
                      <td className="px-4 py-3 font-mono text-xs text-ink">
                        <button type="button" onClick={() => setOpenId(r.id)} className="hover:underline">{r.id}</button>
                        {r.origin === "simulation" && <Badge tone="warning" className="ml-2">SIMULATED</Badge>}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-ink">{r.householdId}</td>
                      <td className="px-4 py-3 text-muted">{r.branch ? `Branch ${r.branch} · ${BRANCH_NAMES[r.branch]}` : "—"}</td>
                      <td className="px-4 py-3 text-ink">{SYMPTOM_LABEL[r.symptom]}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDateTime(r.submittedAt)}</td>
                      <td className="px-4 py-3"><Badge tone={STATUS_TONE[r.status]}>{REPORT_STATUS_LABEL[r.status]}</Badge></td>
                      <td className="px-4 py-3">{actionButtons(r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <ul className="space-y-3 md:hidden" aria-label="Reports">
            {rows.map((r) => (
              <li key={r.id}>
                <Card className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xs text-muted">{r.id}</p>
                      <p className="mt-0.5 font-medium text-ink">{SYMPTOM_LABEL[r.symptom]}</p>
                      <p className="text-sm text-muted">{r.householdId} · Branch {r.branch}</p>
                      <p className="mt-1 text-xs text-muted">{formatDateTime(r.submittedAt)}</p>
                    </div>
                    <Badge tone={STATUS_TONE[r.status]}>{REPORT_STATUS_LABEL[r.status]}</Badge>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                    <Button size="sm" variant="ghost" onClick={() => setOpenId(r.id)}>View details</Button>
                    {r.status === "pending" && r.origin !== "simulation" && canAct ? (
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => setRejecting(r)} icon={<Ban className="h-3.5 w-3.5" />}>Reject</Button>
                        <Button size="sm" variant="primary" onClick={() => void verify(r)} icon={<CircleCheck className="h-3.5 w-3.5" />}>Verify</Button>
                      </div>
                    ) : null}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}

      <ReportDrawer
        report={openReport}
        assets={data.assets}
        householdReports={openReport ? data.reports.filter((r) => r.householdId === openReport.householdId) : []}
        canAct={canAct}
        onClose={() => setOpenId(null)}
        onVerify={(r) => void verify(r)}
        onReject={(r) => setRejecting(r)}
        onViewMap={viewOnMap}
      />

      <Modal
        open={!!rejecting}
        onClose={() => setRejecting(null)}
        size="sm"
        title={`Reject ${rejecting?.id ?? "report"}?`}
        description="Rejected reports are kept for the record but are excluded from fault analysis."
        footer={
          <>
            <Button onClick={() => setRejecting(null)}>Cancel</Button>
            <Button variant="danger" onClick={() => void reject()} disabled={busy}>Reject report</Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          {rejecting ? `${SYMPTOM_LABEL[rejecting.symptom as Symptom]} reported by ${rejecting.householdId} on ${formatDateTime(rejecting.submittedAt)}.` : ""}
        </p>
      </Modal>
    </div>
  );
}
