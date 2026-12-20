import type { Report, ScenarioDef } from "@/types";
import { SCENARIOS, generateScenarioReports, getScenario } from "@/data/scenarios";
import { SEED_ASSETS } from "@/data/himadri";
import { readStore, writeStore } from "./store";
import { wait } from "./api";

const HOUSEHOLD_IDS = SEED_ASSETS.filter((a) => a.type === "household").map((a) => a.id).sort();

export async function listScenarios(): Promise<ScenarioDef[]> {
  await wait(60);
  return SCENARIOS;
}

export async function getActiveScenarioId(): Promise<string | null> {
  await wait(40);
  return readStore().scenarioId;
}

export async function activateScenario(id: string): Promise<ScenarioDef> {
  await wait(180);
  const scenario = getScenario(id);
  if (!scenario) throw new Error("Scenario not found.");
  writeStore({ scenarioId: id });
  return scenario;
}

export async function deactivateScenario(): Promise<void> {
  await wait(80);
  writeStore({ scenarioId: null });
}

/** Deterministic simulated reports for a scenario. Always labelled SIMULATED. */
export async function getScenarioReports(id: string): Promise<Report[]> {
  await wait(60);
  const scenario = getScenario(id);
  if (!scenario) return [];
  return generateScenarioReports(scenario, HOUSEHOLD_IDS);
}
