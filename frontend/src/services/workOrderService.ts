import type { Priority, WorkOrder } from "@/types";
import { SEED_WORK_ORDERS } from "@/data/himadri";
import { nextId } from "@/utils/format";
import { readStore, writeStore } from "./store";
import { wait } from "./api";

const now = () => new Date().toISOString();

function current(): WorkOrder[] {
  return readStore().workOrders ?? (JSON.parse(JSON.stringify(SEED_WORK_ORDERS)) as WorkOrder[]);
}

function save(list: WorkOrder[]) {
  writeStore({ workOrders: list });
}

function update(id: string, change: (wo: WorkOrder) => WorkOrder): WorkOrder {
  const list = current();
  const index = list.findIndex((wo) => wo.id === id);
  if (index < 0) throw new Error("Work order not found.");
  const next = change(list[index]);
  const copy = [...list];
  copy[index] = next;
  save(copy);
  return next;
}

export async function listWorkOrders(): Promise<WorkOrder[]> {
  await wait();
  return current().sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export interface CreateWorkOrderInput {
  pipelineId: string;
  incidentId: string;
  priority: Priority;
  assignee: string | null;
  description: string;
}

export async function createWorkOrder(input: CreateWorkOrderInput): Promise<WorkOrder> {
  await wait(200);
  if (!input.pipelineId || !input.incidentId) throw new Error("Pipeline and incident are required.");
  const list = current();
  const created: WorkOrder = {
    id: nextId("WO-", list.map((w) => w.id)),
    pipelineId: input.pipelineId,
    incidentId: input.incidentId,
    assignee: input.assignee,
    priority: input.priority,
    status: input.assignee ? "assigned" : "open",
    createdAt: now(),
    description: input.description.trim(),
    findings: null,
    faultConfirmed: false,
    inspectedAt: null,
    repairNotes: null,
    resolvedAt: null,
    activity: [
      { at: now(), text: `Work order created from ${input.incidentId}.` },
      ...(input.assignee ? [{ at: now(), text: `Assigned to ${input.assignee}.` }] : []),
    ],
  };
  save([...list, created]);
  return created;
}

export async function assignWorkOrder(id: string, assignee: string | null): Promise<WorkOrder> {
  await wait(150);
  return update(id, (wo) => ({
    ...wo,
    assignee,
    status: wo.status === "resolved" || wo.status === "inspected" ? wo.status : assignee ? "assigned" : "open",
    activity: [
      ...wo.activity,
      { at: now(), text: assignee ? `Assigned to ${assignee}.` : "Technician removed. Returned to open." },
    ],
  }));
}

export async function setWorkPriority(id: string, priority: Priority): Promise<WorkOrder> {
  await wait(120);
  return update(id, (wo) => ({
    ...wo,
    priority,
    activity: [...wo.activity, { at: now(), text: `Priority set to ${priority}.` }],
  }));
}

export interface InspectionInput {
  findings: string;
  faultConfirmed: boolean;
}

export async function submitInspection(id: string, input: InspectionInput): Promise<WorkOrder> {
  await wait(200);
  const findings = input.findings.trim();
  if (findings.length < 10) throw new Error("Findings need at least 10 characters.");
  return update(id, (wo) => {
    if (wo.status !== "assigned" && wo.status !== "inspected") {
      throw new Error("Inspection findings can only be submitted for assigned work.");
    }
    return {
      ...wo,
      findings,
      faultConfirmed: input.faultConfirmed,
      inspectedAt: now(),
      status: "inspected",
      activity: [
        ...wo.activity,
        { at: now(), text: input.faultConfirmed ? "Inspection submitted: fault confirmed." : "Inspection submitted: no fault confirmed." },
      ],
    };
  });
}

export async function completeRepair(id: string, repairNotes: string): Promise<WorkOrder> {
  await wait(200);
  const notes = repairNotes.trim();
  if (notes.length < 5) throw new Error("Repair notes need at least 5 characters.");
  return update(id, (wo) => {
    if (wo.status !== "inspected") throw new Error("Submit inspection findings before marking the repair completed.");
    return {
      ...wo,
      repairNotes: notes,
      status: "resolved",
      resolvedAt: now(),
      activity: [...wo.activity, { at: now(), text: "Repair completed and work order resolved." }],
    };
  });
}
