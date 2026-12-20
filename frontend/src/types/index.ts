export type Role = "resident" | "operator" | "technician";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  title: string;
  householdId?: string;
}

export type AssetType = "source" | "reservoir" | "junction" | "valve" | "household" | "pipeline";

export type Insulation = "None" | "Partial" | "Insulated";
export type InstallationType = "Buried" | "Partially exposed" | "Exposed";

export interface AssetHydraulicProps {
  wntrType: "reservoir" | "junction" | "pipe" | "metadata_only";
  wntrId?: string;
  baseHeadM?: number;
  baseDemandM3s?: number;
  role?: string;
  diameterM?: number;
  nominalDiameterMm?: number;
  lengthM?: number;
  roughness?: number;
  legacyId?: string;
  servicePipeId?: string;
  parentJunctionId?: string;
  attachedPipeId?: string;
}

export interface Asset {
  id: string;
  type: AssetType;
  name: string;
  branch: string | null;
  lat: number;
  lng: number;
  elevationM: number;
  material: string | null;
  installYear: number | null;
  insulation: Insulation | null;
  burialDepthCm: number | null;
  exposure: InstallationType | null;
  from: string | null;
  to: string | null;
  connections: string[];
  notes: string;
  lengthM: number | null;
  hydraulic?: AssetHydraulicProps | null;
}

export type Symptom = "no_water" | "low_pressure" | "normal_flow" | "visible_leak";
export type ReportStatus = "pending" | "verified" | "rejected";
export type ReportOrigin = "village" | "resident" | "simulation";

export interface Report {
  id: string;
  householdId: string;
  branch: string;
  symptom: Symptom;
  status: ReportStatus;
  submittedAt: string;
  origin: ReportOrigin;
  description: string;
  hasPhoto: boolean;
  scenarioId: string | null;
}

export interface Incident {
  id: string;
  title: string;
  branch: string | null;
  status: "open" | "resolved";
  createdAt: string;
  origin: ReportOrigin;
  summary: string;
  scenarioId: string | null;
}

export type WorkStatus = "open" | "assigned" | "inspected" | "resolved";
export type Priority = "low" | "medium" | "high";

export interface WorkOrder {
  id: string;
  pipelineId: string;
  incidentId: string;
  assignee: string | null;
  priority: Priority;
  status: WorkStatus;
  createdAt: string;
  description: string;
  findings: string | null;
  faultConfirmed: boolean;
  inspectedAt: string | null;
  repairNotes: string | null;
  resolvedAt: string | null;
  activity: { at: string; text: string }[];
}

export interface Bulletin {
  id: string;
  date: string;
  title: string;
  body: string;
}

export interface ScenarioDef {
  id: string;
  title: string;
  summary: string;
  expectedTopSegment: string | null;
  expectedEvidence: EvidenceStrength | null;
  expectedOutcome: string;
  overrides: Record<string, Symptom>;
  baseline: "normal" | "silent";
}

export type EvidenceStrength = "low" | "medium" | "high";

export interface ExposureFactor {
  label: string;
  value: string;
  points: number;
}

export interface ExposureAssessment {
  index: number;
  class: "low" | "moderate" | "high";
  factors: ExposureFactor[];
}

export interface DiagnosisCandidate {
  rank: number;
  segmentId: string;
  from: string;
  to: string;
  branch: string | null;
  score: number;
  evidence: EvidenceStrength;
  downstreamCount: number;
  affectedDownstream: string[];
  normalDownstream: string[];
  unknownDownstream: string[];
  exposure: ExposureAssessment;
  reasons: string[];
  recommendation: string;
  equivalentSegments: string[];
}

export type DiagnosisStatus = "ranked" | "insufficient_evidence" | "no_fault_indicated";

export interface DiagnosisResult {
  engine: { name: string; version: string; mode: "live" | "demonstration" };
  generatedAt: string;
  window: { from: string; to: string };
  status: DiagnosisStatus;
  message: string;
  summary: {
    totalHouseholds: number;
    affectedHouseholds: number;
    verifiedReports: number;
    normalFlowReports: number;
  };
  candidates: DiagnosisCandidate[];
}

export type HouseholdState = "affected" | "normal" | "none";
export type SegmentState = "normal" | "investigating" | "suspected" | "confirmed";

/* ------------------------------------------- FastAPI Backend API Contracts */

export type BackendConnectionStatus = "checking" | "connected" | "unavailable" | "demonstration";

export interface BackendHealthResponse {
  project: string;
  village: string;
  status: string;
  api_version?: string;
  network_model?: string;
  backend_mode?: string;
}

export interface BackendNetworkMetadata {
  id: string;
  name: string;
  region: string;
  households: number;
  branches: number;
  centre: [number, number];
  model_type: string;
  is_synthetic: boolean;
  demand_per_household_m3s?: number;
  default_pressure_threshold_m?: number;
}

export interface BackendNetworkResponse {
  village: string;
  reservoirs: string[];
  junctions: string[];
  pipelines: string[];
  source_of_truth?: string;
  metadata?: BackendNetworkMetadata;
  branches?: { id: string; name: string }[];
  assets?: Asset[];
  main_pipeline_ids?: string[];
  valves?: string[];
  households?: string[];
  legacy_id_mapping?: Record<string, unknown>;
}

export type HydraulicScenario = "baseline" | "partial_restriction" | "severe_restriction";

export interface HydraulicSimulationRequest {
  scenario: HydraulicScenario;
  target_pipeline?: string;
  severity_factor?: number;
}

export interface HydraulicBaselineComparison {
  minimum_pressure: number;
  average_pressure: number;
  affected_households: number;
  demand_satisfaction_pct: number;
  min_pressure_delta_m?: number;
  avg_pressure_delta_m?: number;
}

export interface HydraulicSimulationResult {
  scenario: HydraulicScenario;
  target_pipeline: string;
  original_diameter_m?: number;
  effective_diameter_m?: number;
  diameter_factor: number;
  status: string;
  engine?: {
    name: string;
    version: string;
    solver: string;
    mode: string;
  };
  baseline_comparison?: HydraulicBaselineComparison | null;
  pressures: Record<string, number>;
  flows: Record<string, number>;
  household_pressures?: Record<string, number>;
  pipeline_flows?: Record<string, number>;
  minimum_pressure: number;
  average_pressure?: number;
  maximum_pressure?: number;
  affected_households?: number;
  affected_household_ids?: string[];
  total_households?: number;
  demand_satisfaction_pct?: number;
  solver_demand_satisfaction_pct?: number;
  pressure_threshold_m?: number;
  execution_time_ms?: number;
  has_negative_pressure?: boolean;
}

export type BackendExposureLevel = "high" | "medium" | "low";
export type BackendInsulationStatus = "insulated" | "partial" | "uninsulated";

export interface WinterRiskRequest {
  temperature: number;
  exposure_level: BackendExposureLevel;
  insulation_status: BackendInsulationStatus;
  pipeline_id?: string;
}

export interface WinterRiskFactor {
  factor: string;
  value: string;
  points: number;
}

export interface WinterRiskResult {
  winter_risk_score: number;
  risk_level: "High" | "Moderate" | "Low";
  pipeline_id?: string | null;
  model_type?: string;
  is_validated?: boolean;
  inputs?: {
    temperature: number;
    exposure_level: BackendExposureLevel;
    insulation_status: BackendInsulationStatus;
  };
  contributing_factors?: WinterRiskFactor[];
  limitations?: string[];
}

export interface ResponseStrategyResult {
  strategy: string;
  description?: string;
  diameter_factor?: number;
  effective_diameter_m?: number;
  minimum_pressure: number;
  average_pressure?: number;
  maximum_pressure?: number;
  demand_satisfaction_pct?: number;
  affected_households?: number;
  total_households?: number;
  hydraulic_feasibility?: "feasible" | "marginal" | "infeasible_negative_pressure";
  gain_over_no_action_m?: number;
  execution_time_ms?: number;
}

export interface ResponseComparisonResult {
  scenario: string;
  target_pipeline?: string;
  nominal_diameter_m?: number;
  incident_diameter_factor?: number;
  pressure_threshold_m?: number;
  engine?: {
    name: string;
    version: string;
    mode: string;
  };
  strategies: ResponseStrategyResult[];
  limitations?: string[];
}
