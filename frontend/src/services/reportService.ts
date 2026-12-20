import type { Report, ReportStatus, Symptom } from "@/types";
import { RESIDENT_HOUSEHOLD_ID, SEED_REPORTS } from "@/data/himadri";
import { generateScenarioReports, getScenario } from "@/data/scenarios";
import { SEED_ASSETS } from "@/data/himadri";
import { nextId } from "@/utils/format";
import { readStore, writeStore } from "./store";
import { wait } from "./api";

const HOUSEHOLD_IDS = SEED_ASSETS.filter((a) => a.type === "household").map((a) => a.id).sort();
const RESIDENT_SYMPTOMS: Symptom[] = ["no_water", "low_pressure", "visible_leak"];

export interface ResidentReportInput {
  householdId: string;
  symptom: Symptom;
  description: string;
  hasPhoto: boolean;
}

function allReportIds(): string[] {
  const store = readStore();
  return [...SEED_REPORTS, ...store.residentReports].map((r) => r.id);
}

/** Village reports: seed records plus reports submitted in this browser. */
export async function listVillageReports(): Promise<Report[]> {
  await wait();
  const store = readStore();
  return [...SEED_REPORTS, ...store.residentReports]
    .map((r) => ({ ...r, status: (store.reportStatus[r.id] ?? r.status) as ReportStatus }))
    .sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt));
}

export async function listSimulationReports(scenarioId: string): Promise<Report[]> {
  await wait(80);
  const scenario = getScenario(scenarioId);
  if (!scenario) return [];
  return generateScenarioReports(scenario, HOUSEHOLD_IDS);
}

export async function submitResidentReport(input: ResidentReportInput): Promise<Report> {
  await wait(300);
  if (!HOUSEHOLD_IDS.includes(input.householdId)) throw new Error("Household ID was not found in Himadri-01.");
  if (!RESIDENT_SYMPTOMS.includes(input.symptom)) throw new Error("Please choose what you are experiencing.");
  const description = input.description.trim();
  if (description.length > 500) throw new Error("Description must be 500 characters or fewer.");

  const report: Report = {
    id: nextId("R-", allReportIds()),
    householdId: input.householdId,
    branch: input.householdId.split("-")[1].charAt(0),
    symptom: input.symptom,
    status: "pending",
    submittedAt: new Date().toISOString(),
    origin: "resident",
    description,
    hasPhoto: input.hasPhoto,
    scenarioId: null,
  };
  const store = readStore();
  writeStore({ residentReports: [...store.residentReports, report] });
  return report;
}

export async function setReportStatus(id: string, status: Exclude<ReportStatus, "pending">): Promise<void> {
  await wait(150);
  if (id.startsWith("SIM-")) throw new Error("Simulated reports cannot be verified or rejected.");
  if (!allReportIds().includes(id)) throw new Error("Report not found.");
  const store = readStore();
  writeStore({ reportStatus: { ...store.reportStatus, [id]: status } });
}

export const RESIDENT_HOUSEHOLD = RESIDENT_HOUSEHOLD_ID;
