"use client";

import { useState } from "react";
import { MapPin, Check } from "lucide-react";
import type { Incident, Priority, WorkOrder, WorkStatus } from "@/types";
import { useData } from "@/context/DataContext";
import { useUi } from "@/context/UiContext";
import { Badge, Button, Card, Field, Modal, Notice, cx, inputClass, type Tone } from "@/components/common/ui";
import { PRIORITY_LABEL, WORK_STATUS_LABEL, formatDateTime } from "@/utils/format";
import { errorMessage } from "@/services/api";
import { requireText, cleanErrors, type FieldErrors } from "@/utils/validation";

export const TECHNICIANS = ["Ravi Negi", "Meena Bisht", "Arjun Thapa"];

export const STATUS_TONE: Record<WorkStatus, Tone> = {
  open: "neutral",
  assigned: "navy",
  inspected: "warning",
  resolved: "stable",
};

const STEPS: WorkStatus[] = ["open", "assigned", "inspected", "resolved"];

export function StatusStepper({ status }: { status: WorkStatus }) {
  const current = STEPS.indexOf(status);
  return (
    <ol className="grid grid-cols-4 gap-2" aria-label={`Repair progress: ${WORK_STATUS_LABEL[status]}`}>
      {STEPS.map((s, i) => {
        const done = i <= current;
        return (
          <li key={s} className="min-w-0">
            <div className={cx("h-1 rounded-full", done ? "bg-navy" : "bg-line")} aria-hidden="true" />
            <p className={cx("mt-1.5 truncate text-xs", done ? "font-medium text-ink" : "text-muted")}>
              {WORK_STATUS_LABEL[s]}
              {i === current && <span className="sr-only"> (current)</span>}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

export function CreateWorkOrderModal({
  open,
  onClose,
  incidents,
  pipelineIds,
  defaultPipeline,
}: {
  open: boolean;
  onClose: () => void;
  incidents: Incident[];
  pipelineIds: string[];
  defaultPipeline?: string;
}) {
  const data = useData();
  const { toast } = useUi();
  const [pipelineId, setPipelineId] = useState(defaultPipeline ?? "");
  const [incidentId, setIncidentId] = useState(incidents[0]?.id ?? "");
  const [priority, setPriority] = useState<Priority>("medium");
  const [assignee, setAssignee] = useState("");
  const [description, setDescription] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = cleanErrors({
      pipelineId: pipelineId ? null : "Choose the pipe segment to inspect.",
      incidentId: incidentId ? null : "Choose the related incident.",
      description: requireText(description, "Description", 10, 300),
    });
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      const created = await data.createWorkOrder({
        pipelineId,
        incidentId,
        priority,
        assignee: assignee || null,
        description,
      });
      toast(`${created.id} created.`, "success");
      setDescription("");
      onClose();
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create work order"
      description="Ask a technician to inspect a pipe segment linked to an incident."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit" form="create-wo-form" disabled={saving}>
            {saving ? "Creating…" : "Create work order"}
          </Button>
        </>
      }
    >
      <form id="create-wo-form" noValidate onSubmit={submit} className="space-y-4">
        <Field label="Pipe segment" htmlFor="wo-pipeline" error={errors.pipelineId}>
          <select id="wo-pipeline" className={inputClass} value={pipelineId} onChange={(e) => setPipelineId(e.target.value)} aria-invalid={!!errors.pipelineId}>
            <option value="">Select a pipe segment</option>
            {pipelineIds.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </Field>
        <Field label="Related incident" htmlFor="wo-incident" error={errors.incidentId}>
          <select id="wo-incident" className={inputClass} value={incidentId} onChange={(e) => setIncidentId(e.target.value)}>
            <option value="">Select an incident</option>
            {incidents.map((i) => (
              <option key={i.id} value={i.id}>{i.id} · {i.title}</option>
            ))}
          </select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Priority" htmlFor="wo-priority">
            <select id="wo-priority" className={inputClass} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => (
                <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>
              ))}
            </select>
          </Field>
          <Field label="Assign technician" htmlFor="wo-assignee" hint="Optional. You can assign later.">
            <select id="wo-assignee" className={inputClass} value={assignee} onChange={(e) => setAssignee(e.target.value)}>
              <option value="">Unassigned</option>
              {TECHNICIANS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Work description" htmlFor="wo-description" error={errors.description} hint="What should the technician check?">
          <textarea
            id="wo-description"
            rows={3}
            className={cx(inputClass, "h-auto py-2")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            aria-invalid={!!errors.description}
            aria-describedby={errors.description ? "wo-description-error" : undefined}
          />
        </Field>
      </form>
    </Modal>
  );
}

function Activity({ wo }: { wo: WorkOrder }) {
  return (
    <ol className="space-y-3">
      {[...wo.activity].reverse().map((a, i) => (
        <li key={`${a.at}-${i}`} className="flex gap-3 text-sm">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-ice" aria-hidden="true" />
          <div>
            <p className="text-ink">{a.text}</p>
            <p className="text-xs text-muted">{formatDateTime(a.at)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function WorkOrderDetail({
  wo,
  role,
  onOpenLocation,
}: {
  wo: WorkOrder;
  role: "operator" | "technician";
  onOpenLocation: (pipelineId: string) => void;
}) {
  const data = useData();
  const { toast } = useUi();
  const [findings, setFindings] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [repairNotes, setRepairNotes] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);

  const canInspect = role === "technician" && (wo.status === "assigned" || wo.status === "inspected");
  const canComplete = role === "technician" && wo.status === "inspected";

  const submitInspection = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = requireText(findings, "Findings", 10, 800);
    setErrors(err ? { findings: err } : {});
    if (err) return;
    setSaving(true);
    try {
      await data.submitInspection(wo.id, { findings, faultConfirmed: confirmed });
      toast("Inspection findings submitted to the operator.", "success");
      setFindings("");
      setConfirmed(false);
    } catch (e2) {
      toast(errorMessage(e2), "error");
    } finally {
      setSaving(false);
    }
  };

  const completeRepair = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = requireText(repairNotes, "Repair notes", 5, 800);
    setErrors(err ? { repairNotes: err } : {});
    if (err) return;
    setSaving(true);
    try {
      await data.completeRepair(wo.id, repairNotes);
      toast(`${wo.id} marked as repaired.`, "success");
      setRepairNotes("");
    } catch (e2) {
      toast(errorMessage(e2), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="flex flex-col">
      <div className="space-y-5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="font-mono text-xs text-muted">{wo.id} · {wo.incidentId}</p>
            <h2 className="mt-1 font-mono text-lg font-semibold text-ink">{wo.pipelineId}</h2>
            <p className="mt-1 text-sm text-muted">{wo.description}</p>
          </div>
          <Badge tone={STATUS_TONE[wo.status]}>{WORK_STATUS_LABEL[wo.status]}</Badge>
        </div>

        <StatusStepper status={wo.status} />

        <dl className="grid grid-cols-2 gap-4 text-sm">
          <div><dt className="text-muted">Technician</dt><dd className="mt-0.5 text-ink">{wo.assignee ?? "Unassigned"}</dd></div>
          <div><dt className="text-muted">Priority</dt><dd className="mt-0.5 text-ink">{PRIORITY_LABEL[wo.priority]}</dd></div>
          <div><dt className="text-muted">Created</dt><dd className="mt-0.5 text-ink">{formatDateTime(wo.createdAt)}</dd></div>
          <div><dt className="text-muted">Inspected</dt><dd className="mt-0.5 text-ink">{wo.inspectedAt ? formatDateTime(wo.inspectedAt) : "Not yet"}</dd></div>
        </dl>

        <Button
          data-tour="open-location"
          onClick={() => onOpenLocation(wo.pipelineId)}
          icon={<MapPin className="h-4 w-4" />}
          className="w-full sm:w-auto"
        >
          Open asset location
        </Button>

        {wo.findings && (
          <section aria-labelledby={`find-${wo.id}`} className="rounded-md bg-canvas p-4">
            <h3 id={`find-${wo.id}`} className="text-xs font-medium uppercase tracking-[0.06em] text-muted">Inspection report</h3>
            <p className="mt-2 text-sm text-ink">{wo.findings}</p>
            <p className="mt-2 text-xs text-muted">
              {wo.faultConfirmed ? "Technician confirmed a fault on site." : "Technician did not confirm a fault on site."}
            </p>
          </section>
        )}
        {wo.repairNotes && (
          <section className="rounded-md bg-canvas p-4">
            <h3 className="text-xs font-medium uppercase tracking-[0.06em] text-muted">Repair notes</h3>
            <p className="mt-2 text-sm text-ink">{wo.repairNotes}</p>
          </section>
        )}

        {role === "technician" && (
          <section data-tour="inspection-form" aria-labelledby={`insp-${wo.id}`} className="space-y-3 border-t border-line pt-5">
            <h3 id={`insp-${wo.id}`} className="text-sm font-semibold text-ink">Record inspection findings</h3>
            {canInspect ? (
              <form noValidate onSubmit={submitInspection} className="space-y-3">
                <Field label="Findings" htmlFor="findings" error={errors.findings} hint="Describe what you saw and tested on site.">
                  <textarea id="findings" rows={4} className={cx(inputClass, "h-auto py-2")} value={findings} onChange={(e) => setFindings(e.target.value)} aria-invalid={!!errors.findings} />
                </Field>
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="h-4 w-4 accent-navy" />
                  Fault confirmed on site
                </label>
                <Button type="submit" disabled={saving} icon={<Check className="h-4 w-4" />}>Submit findings</Button>
              </form>
            ) : (
              <p className="text-sm text-muted">Inspection findings are recorded once work is assigned to you.</p>
            )}
          </section>
        )}

        {role === "technician" && (
          <section aria-labelledby={`rep-${wo.id}`} className="space-y-3 border-t border-line pt-5">
            <h3 id={`rep-${wo.id}`} className="text-sm font-semibold text-ink">Repair</h3>
            {!canComplete && wo.status !== "resolved" && (
              <Notice>Submit inspection findings first. The repair can then be recorded and completed.</Notice>
            )}
            {wo.status === "resolved" && <Notice>This repair is complete and recorded.</Notice>}
            {canComplete && (
              <form noValidate onSubmit={completeRepair} className="space-y-3">
                <Field label="Repair notes" htmlFor="repair-notes" error={errors.repairNotes} hint="What was repaired and how it was tested.">
                  <textarea id="repair-notes" rows={3} className={cx(inputClass, "h-auto py-2")} value={repairNotes} onChange={(e) => setRepairNotes(e.target.value)} aria-invalid={!!errors.repairNotes} />
                </Field>
                <Button data-tour="mark-complete" type="submit" variant="primary" disabled={saving}>Mark repair completed</Button>
              </form>
            )}
            {!canComplete && wo.status !== "resolved" && (
              <Button data-tour="mark-complete" disabled>Mark repair completed</Button>
            )}
          </section>
        )}

        <section aria-labelledby={`act-${wo.id}`} className="border-t border-line pt-5">
          <h3 id={`act-${wo.id}`} className="mb-3 text-sm font-semibold text-ink">Activity</h3>
          <Activity wo={wo} />
        </section>
      </div>
    </Card>
  );
}
