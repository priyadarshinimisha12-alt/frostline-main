"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Wrench } from "lucide-react";
import { useData } from "@/context/DataContext";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, Skeleton, cx, inputClass } from "@/components/common/ui";
import { CreateWorkOrderModal, STATUS_TONE, TECHNICIANS, WorkOrderDetail } from "@/components/work-orders/WorkOrderPanels";
import { PRIORITY_LABEL, WORK_STATUS_LABEL, formatDateTime } from "@/utils/format";
import { errorMessage } from "@/services/api";
import type { Priority, WorkOrder } from "@/types";

export default function WorkOrdersPage() {
  const data = useData();
  const { user } = useAuth();
  const { toast } = useUi();
  const router = useRouter();
  const isOperator = user?.role === "operator";
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const myOrders = useMemo(
    () => data.workOrders.filter((w) => (isOperator ? true : w.assignee === user?.name)),
    [data.workOrders, isOperator, user?.name],
  );

  const pipelineIds = useMemo(() => data.assets.filter((a) => a.type === "pipeline").map((a) => a.id), [data.assets]);
  const openIncidents = data.incidents.filter((i) => i.status === "open");

  useEffect(() => {
    if (!selectedId && myOrders.length > 0) {
      const preferred = myOrders.find((w) => w.status === "assigned" || w.status === "inspected") ?? myOrders[0];
      setSelectedId(preferred.id);
    }
  }, [myOrders, selectedId]);

  const selected: WorkOrder | null = myOrders.find((w) => w.id === selectedId) ?? null;

  const openLocation = (pipelineId: string) => {
    data.setFocusAssetId(pipelineId);
    router.push("/network");
  };

  const changeAssignee = async (wo: WorkOrder, value: string) => {
    try {
      await data.assignWorkOrder(wo.id, value || null);
      toast(value ? `${wo.id} assigned to ${value}.` : `${wo.id} is now unassigned.`, "success");
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };

  const changePriority = async (wo: WorkOrder, value: Priority) => {
    try {
      await data.setWorkPriority(wo.id, value);
      toast(`${wo.id} priority set to ${PRIORITY_LABEL[value].toLowerCase()}.`, "success");
    } catch (e) {
      toast(errorMessage(e), "error");
    }
  };

  if (data.status === "error") {
    return <ErrorState title="Work orders could not be loaded" message={data.error ?? ""} onRetry={() => void data.reload()} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={isOperator ? "Himadri-01 · Maintenance" : "Field work"}
        title={isOperator ? "Work Orders" : "My Work"}
        description={
          isOperator
            ? "Create work orders from incidents, assign technicians, set priority and review inspection findings as repairs progress."
            : "Work orders assigned to you. Open the location, record what you find and mark the repair completed."
        }
        actions={
          isOperator ? (
            <Button variant="primary" onClick={() => setCreating(true)} icon={<Plus className="h-4 w-4" />}>
              Create work order
            </Button>
          ) : undefined
        }
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section data-tour={isOperator ? "work-order-assign" : "my-work"} aria-labelledby="wo-list-heading" className="min-w-0">
          <h2 id="wo-list-heading" className="sr-only">Work order list</h2>
          {data.status === "loading" ? (
            <Card className="space-y-3 p-5">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</Card>
          ) : myOrders.length === 0 ? (
            <Card>
              <EmptyState
                icon={<Wrench className="h-4 w-4" />}
                title={isOperator ? "No work orders yet" : "No work assigned to you"}
                description={isOperator ? "Create a work order from an active incident to start maintenance." : "When the operator assigns a pipe inspection to you, it appears here."}
              />
            </Card>
          ) : isOperator ? (
            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                  <thead className="border-b border-line bg-ice-mist/60 text-left font-mono text-[10.5px] font-medium uppercase tracking-[0.06em] text-muted">
                    <tr>
                      <th scope="col" className="px-4 py-3">Work order</th>
                      <th scope="col" className="px-4 py-3">Pipeline</th>
                      <th scope="col" className="px-4 py-3">Incident</th>
                      <th scope="col" className="px-4 py-3">Technician</th>
                      <th scope="col" className="px-4 py-3">Priority</th>
                      <th scope="col" className="px-4 py-3">Created</th>
                      <th scope="col" className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {myOrders.map((w) => (
                      <tr
                        key={w.id}
                        onClick={() => setSelectedId(w.id)}
                        className={cx("cursor-pointer transition-colors hover:bg-ice-mist/35", selectedId === w.id && "bg-ice-mist/55")}
                      >
                        <td className="px-4 py-3">
                          <button type="button" onClick={() => setSelectedId(w.id)} className="font-mono text-xs font-medium text-ink hover:underline">
                            {w.id}
                          </button>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-ink">{w.pipelineId}</td>
                        <td className="px-4 py-3 font-mono text-xs text-muted">{w.incidentId}</td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <label className="sr-only" htmlFor={`assign-${w.id}`}>Technician for {w.id}</label>
                          <select id={`assign-${w.id}`} className="h-8 rounded-md border border-line bg-surface px-2 text-sm" value={w.assignee ?? ""} onChange={(e) => void changeAssignee(w, e.target.value)}>
                            <option value="">Unassigned</option>
                            {TECHNICIANS.map((t) => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <label className="sr-only" htmlFor={`prio-${w.id}`}>Priority for {w.id}</label>
                          <select id={`prio-${w.id}`} className="h-8 rounded-md border border-line bg-surface px-2 text-sm" value={w.priority} onChange={(e) => void changePriority(w, e.target.value as Priority)}>
                            {(Object.keys(PRIORITY_LABEL) as Priority[]).map((p) => (
                              <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDateTime(w.createdAt)}</td>
                        <td className="px-4 py-3"><Badge tone={STATUS_TONE[w.status]}>{WORK_STATUS_LABEL[w.status]}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          ) : (
            <ul className="space-y-3">
              {myOrders.map((w) => (
                <li key={w.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(w.id)}
                    aria-pressed={selectedId === w.id}
                    className={cx(
                      "w-full rounded-lg border bg-surface p-4 text-left transition-colors hover:border-ice",
                      selectedId === w.id ? "border-navy" : "border-line",
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs text-muted">{w.id} · {w.incidentId}</p>
                        <p className="mt-0.5 font-mono font-medium text-ink">{w.pipelineId}</p>
                        <p className="mt-1 text-sm text-muted">{PRIORITY_LABEL[w.priority]} priority · created {formatDateTime(w.createdAt)}</p>
                      </div>
                      <Badge tone={STATUS_TONE[w.status]}>{WORK_STATUS_LABEL[w.status]}</Badge>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {isOperator && (
            <p className="mt-3 text-xs text-muted">
              Technicians: {TECHNICIANS.join(", ")}. Select a row to review progress and inspection findings.
            </p>
          )}
        </section>

        <section aria-label="Work order details" className="min-w-0">
          {selected ? (
            <WorkOrderDetail
              key={selected.id}
              wo={selected}
              role={isOperator ? "operator" : "technician"}
              onOpenLocation={openLocation}
            />
          ) : (
            <Card>
              <EmptyState title="Select a work order" description="Its progress, findings and activity appear here." />
            </Card>
          )}
          {isOperator && openIncidents.length === 0 && (
            <p className="mt-4 text-xs text-muted">No open incidents are available for new work orders.</p>
          )}
        </section>
      </div>

      <CreateWorkOrderModal
        open={creating}
        onClose={() => setCreating(false)}
        incidents={openIncidents}
        pipelineIds={pipelineIds}
      />
    </div>
  );
}
