import type { Report, ScenarioDef, Symptom } from "@/types";
import { DEMO_NOW, RESIDENT_HOUSEHOLD_ID } from "@/data/himadri";

/**
 * Predefined simulator scenarios for Himadri-01.
 * Each scenario is deterministic: the same scenario always produces the same
 * simulated reports, and therefore the same diagnosis result.
 */
export const SCENARIOS: ScenarioDef[] = [
  {
    id: "branch-a-supply-failure",
    title: "Branch A Supply Failure",
    summary: "All eight Upper Terrace households report no water. Every other household reports normal flow.",
    expectedTopSegment: "P-A0",
    expectedEvidence: "high",
    expectedOutcome: "The branch A main is ranked first with high evidence strength.",
    baseline: "normal",
    overrides: {
      "HH-A01": "no_water",
      "HH-A02": "no_water",
      "HH-A03": "no_water",
      "HH-A04": "no_water",
      "HH-A05": "no_water",
      "HH-A06": "no_water",
      "HH-A07": "no_water",
      "HH-A08": "no_water",
    },
  },
  {
    id: "branch-c-low-pressure",
    title: "Branch C Low Pressure",
    summary: "Households downstream of the second River Bend junction report low pressure. Upstream households report normal flow.",
    expectedTopSegment: "P-C2",
    expectedEvidence: "high",
    expectedOutcome: "The River Bend segment between junctions 2 and 3 is ranked first.",
    baseline: "normal",
    overrides: {
      "HH-C05": "low_pressure",
      "HH-C06": "low_pressure",
      "HH-C07": "low_pressure",
      "HH-C08": "low_pressure",
    },
  },
  {
    id: "multiple-household-disruption",
    title: "Multiple Household Disruption",
    summary: "Five scattered households across three branches report supply loss. No other household has reported.",
    expectedTopSegment: "P-T2",
    expectedEvidence: "low",
    expectedOutcome:
      "The reports do not localise to one branch. The reservoir outlet main ranks first, but with low evidence strength.",
    baseline: "silent",
    overrides: {
      "HH-B02": "no_water",
      "HH-B06": "low_pressure",
      "HH-D03": "no_water",
      "HH-D07": "low_pressure",
      "HH-E04": "no_water",
    },
  },
  {
    id: "simulated-pipeline-leakage",
    title: "Simulated Pipeline Leakage",
    summary: "Visible leakage is reported by the four households downstream of the Northern Ridge second junction.",
    expectedTopSegment: "P-E2",
    expectedEvidence: "high",
    expectedOutcome: "The Northern Ridge segment between junctions 2 and 3 is ranked first.",
    baseline: "normal",
    overrides: {
      "HH-E05": "visible_leak",
      "HH-E06": "visible_leak",
      "HH-E07": "visible_leak",
      "HH-E08": "visible_leak",
    },
  },
  {
    id: "normal-operating-conditions",
    title: "Normal Operating Conditions",
    summary: "All forty households report normal flow. The engine should indicate no fault.",
    expectedTopSegment: null,
    expectedEvidence: null,
    expectedOutcome: "No fault is indicated. No candidate segment is ranked.",
    baseline: "normal",
    overrides: {},
  },
];

export function getScenario(id: string | null | undefined): ScenarioDef | null {
  return SCENARIOS.find((s) => s.id === id) ?? null;
}

const SYMPTOM_TEXT: Record<Symptom, string> = {
  no_water: "No water at the tap",
  low_pressure: "Low pressure at the tap",
  normal_flow: "Normal flow",
  visible_leak: "Visible leakage",
};

export function symptomText(symptom: Symptom) {
  return SYMPTOM_TEXT[symptom];
}

/**
 * Builds the simulated reports for a scenario. Reports are labelled with the
 * SIMULATED origin and are never stored alongside village records.
 */
export function generateScenarioReports(scenario: ScenarioDef, householdIds: string[]): Report[] {
  const base = new Date(DEMO_NOW).getTime();
  const reports: Report[] = [];
  householdIds.forEach((householdId, index) => {
    let symptom: Symptom | undefined = scenario.overrides[householdId];
    if (!symptom && scenario.baseline === "normal") symptom = "normal_flow";
    if (!symptom) return;
    const when = new Date(base - (householdIds.length - index) * 4 * 60 * 1000).toISOString();
    reports.push({
      id: `SIM-${scenario.id.split("-").map((p) => p[0]).join("").toUpperCase()}-${householdId.slice(3)}`,
      householdId,
      branch: householdId.split("-")[1].charAt(0),
      symptom,
      status: "verified",
      submittedAt: when,
      origin: "simulation",
      description: `SIMULATED: ${SYMPTOM_TEXT[symptom]} (scenario: ${scenario.title}).`,
      hasPhoto: false,
      scenarioId: scenario.id,
    });
  });
  return reports;
}

export { RESIDENT_HOUSEHOLD_ID };
