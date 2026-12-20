import type { Bulletin, Incident, ScenarioDef } from "@/types";
import { SEED_BULLETINS, SEED_INCIDENTS, VILLAGE } from "@/data/himadri";
import { getScenario } from "@/data/scenarios";
import { wait } from "./api";

export async function getVillage() {
  await wait(60);
  return VILLAGE;
}

export async function getBulletins(): Promise<Bulletin[]> {
  await wait(80);
  return SEED_BULLETINS;
}

/** Incident list for the active dataset. Simulation replaces village incidents. */
export async function getIncidents(scenarioId: string | null): Promise<Incident[]> {
  await wait(80);
  const scenario = getScenario(scenarioId);
  if (!scenario) return SEED_INCIDENTS;
  return [simulationIncident(scenario)];
}

export function simulationIncident(scenario: ScenarioDef): Incident {
  return {
    id: `SIM-INC-${scenario.id.split("-").map((p) => p[0]).join("").toUpperCase()}`,
    title: `SIMULATED · ${scenario.title}`,
    branch: null,
    status: "open",
    createdAt: "2026-01-18T08:00:00+05:30",
    origin: "simulation",
    summary: scenario.summary,
    scenarioId: scenario.id,
  };
}
