import type { EvidenceStrength, Priority, ReportStatus, Symptom, WorkStatus } from "@/types";

export const SYMPTOM_LABEL: Record<Symptom, string> = {
  no_water: "No water",
  low_pressure: "Low pressure",
  normal_flow: "Normal flow",
  visible_leak: "Visible leakage",
};

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  pending: "Pending review",
  verified: "Verified",
  rejected: "Rejected",
};

export const WORK_STATUS_LABEL: Record<WorkStatus, string> = {
  open: "Open",
  assigned: "Assigned",
  inspected: "Inspected",
  resolved: "Resolved",
};

export const PRIORITY_LABEL: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const EVIDENCE_LABEL: Record<EvidenceStrength, string> = {
  low: "Low evidence",
  medium: "Medium evidence",
  high: "High evidence",
};

const IST = "Asia/Kolkata";

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: IST,
  }).format(d);
}

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: IST }).format(d);
}

export function toDateInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: IST }).format(d);
  return parts;
}

export function formatNumber(n: number | null | undefined, suffix = ""): string {
  if (n === null || n === undefined) return "—";
  return `${n.toLocaleString("en-IN")}${suffix}`;
}

export function pluralize(n: number, word: string, plural = `${word}s`): string {
  return `${n} ${n === 1 ? word : plural}`;
}

export function nextId(prefix: string, existing: string[]): string {
  const max = existing.reduce((acc, id) => {
    const n = Number(id.replace(/\D/g, ""));
    return Number.isFinite(n) && n > acc ? n : acc;
  }, 0);
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}
