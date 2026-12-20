import type { Role } from "@/types";

export interface TourStep {
  id: string;
  title: string;
  body: string;
  route: string;
  /** CSS selector of a stable data-tour anchor on the target page. */
  target: string;
}

/** Operator tour: seven steps across the actual interface. */
const OPERATOR_STEPS: TourStep[] = [
  {
    id: "op-overview",
    title: "Dashboard overview",
    body: "These four figures summarise the village: total households, households with a verified supply problem, active incidents and open work orders.",
    route: "/dashboard",
    target: '[data-tour="stat-cards"]',
  },
  {
    id: "op-network",
    title: "Village network",
    body: "The map shows the water source, reservoir, junctions, valves and households. Pipe colours show normal segments, segments under investigation, suspected faults and confirmed faults.",
    route: "/network",
    target: '[data-tour="network-map"]',
  },
  {
    id: "op-reports",
    title: "Household reports",
    body: "Residents report problems from their phones. Verify genuine reports here and reject invalid ones. Only verified reports are used for analysis.",
    route: "/reports",
    target: '[data-tour="reports-table"]',
  },
  {
    id: "op-diagnosis",
    title: "Fault diagnosis",
    body: "Run the analysis here. The engine combines verified reports with the pipe network and returns probable fault locations for field inspection.",
    route: "/diagnosis",
    target: '[data-tour="run-analysis"]',
  },
  {
    id: "op-evidence",
    title: "Evidence panel",
    body: "Each candidate shows its ranking position, evidence strength and the reasons it was selected. Open 'Why was this pipeline selected?' to read them.",
    route: "/diagnosis",
    target: '[data-tour="evidence-panel"]',
  },
  {
    id: "op-work-orders",
    title: "Work orders",
    body: "Turn a candidate into a work order, assign a technician, set priority and follow inspection findings through to repair.",
    route: "/work-orders",
    target: '[data-tour="work-order-assign"]',
  },
  {
    id: "op-simulation",
    title: "Simulation",
    body: "Test FROSTLINE with predefined disruption scenarios. Simulated reports are always labelled and kept separate from village records.",
    route: "/simulation",
    target: '[data-tour="scenario-list"]',
  },
];

const RESIDENT_STEPS: TourStep[] = [
  {
    id: "res-household",
    title: "Your household",
    body: "This is your registered household ID. Check it before you report a problem so the team can find your home.",
    route: "/resident",
    target: '[data-tour="household-card"]',
  },
  {
    id: "res-report",
    title: "Report an issue",
    body: "Tap here if water is missing, weak or leaking. The form takes about a minute.",
    route: "/resident",
    target: '[data-tour="report-button"]',
  },
  {
    id: "res-my-reports",
    title: "Your reports",
    body: "Every report you send appears here with a plain status, so you always know where it stands.",
    route: "/resident",
    target: '[data-tour="my-reports"]',
  },
  {
    id: "res-updates",
    title: "Village updates",
    body: "Announcements from the water committee, such as planned inspections or temporary reductions, appear here.",
    route: "/resident",
    target: '[data-tour="service-updates"]',
  },
];

const TECHNICIAN_STEPS: TourStep[] = [
  {
    id: "tech-work",
    title: "Your assigned work",
    body: "Work orders assigned to you appear in this list. Select one to see its details.",
    route: "/work-orders",
    target: '[data-tour="my-work"]',
  },
  {
    id: "tech-location",
    title: "Open the asset location",
    body: "Open the pipe location on the network map before you travel, so you know which segment to inspect.",
    route: "/work-orders",
    target: '[data-tour="open-location"]',
  },
  {
    id: "tech-inspection",
    title: "Record inspection findings",
    body: "Describe what you found on site and whether the fault is confirmed. Findings are shared with the operator.",
    route: "/work-orders",
    target: '[data-tour="inspection-form"]',
  },
  {
    id: "tech-complete",
    title: "Mark the repair completed",
    body: "After repair, add repair notes and mark the work order completed. This closes the work order for the operator.",
    route: "/work-orders",
    target: '[data-tour="mark-complete"]',
  },
];

export const TOUR_STEPS: Record<Role, TourStep[]> = {
  operator: OPERATOR_STEPS,
  resident: RESIDENT_STEPS,
  technician: TECHNICIAN_STEPS,
};

export const TOUR_TITLE: Record<Role, string> = {
  operator: "operator dashboard",
  resident: "resident portal",
  technician: "technician workspace",
};
