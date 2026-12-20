"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type {
  Asset,
  BackendConnectionStatus,
  BackendHealthResponse,
  Bulletin,
  HydraulicSimulationResult,
  Incident,
  InstallationType,
  Insulation,
  Priority,
  Report,
  ReportStatus,
  ScenarioDef,
  Symptom,
  WorkOrder,
} from "@/types";
import { VILLAGE } from "@/data/himadri";
import { getScenario } from "@/data/scenarios";
import * as villageService from "@/services/villageService";
import * as reportService from "@/services/reportService";
import * as workOrderService from "@/services/workOrderService";
import * as assetService from "@/services/assetService";
import * as simulationService from "@/services/simulationService";
import { checkBackendHealth, fetchBackendNetwork } from "@/services/backendApi";
import type { ResidentReportInput } from "@/services/reportService";
import type { CreateWorkOrderInput, InspectionInput } from "@/services/workOrderService";
import type { AssetEditInput } from "@/services/assetService";
import { errorMessage } from "@/services/api";

/**
 * Shared village data. Holds the active dataset (village records OR simulation),
 * never both, so simulated reports cannot mix with genuine resident reports.
 *
 * Network topology is loaded from the FastAPI canonical backend when reachable.
 * If the backend is unavailable, the frontend falls back explicitly to the
 * labelled demonstration dataset without pretending it is live.
 */
export type DatasetLabel = "village" | "simulation";
export type NetworkDataSource = "backend" | "demonstration";

interface DataContextValue {
  status: "loading" | "ready" | "error";
  error: string | null;
  village: typeof VILLAGE;
  assets: Asset[];
  networkSource: NetworkDataSource;
  networkError: string | null;
  backendStatus: BackendConnectionStatus;
  backendHealth: BackendHealthResponse | null;
  legacyIdMapping: Record<string, unknown> | null;
  hydraulicResult: HydraulicSimulationResult | null;
  setHydraulicResult: (result: HydraulicSimulationResult | null) => void;
  checkBackend: () => Promise<void>;
  bulletins: Bulletin[];
  villageReports: Report[];
  simulationReports: Report[];
  reports: Report[];
  incidents: Incident[];
  workOrders: WorkOrder[];
  scenario: ScenarioDef | null;
  dataset: DatasetLabel;
  focusAssetId: string | null;
  setFocusAssetId: (id: string | null) => void;
  reload: () => Promise<void>;
  submitResidentReport: (input: ResidentReportInput) => Promise<Report>;
  setReportStatus: (id: string, status: Exclude<ReportStatus, "pending">) => Promise<void>;
  activateScenario: (id: string) => Promise<ScenarioDef>;
  deactivateScenario: () => Promise<void>;
  createWorkOrder: (input: CreateWorkOrderInput) => Promise<WorkOrder>;
  assignWorkOrder: (id: string, assignee: string | null) => Promise<WorkOrder>;
  setWorkPriority: (id: string, priority: Priority) => Promise<WorkOrder>;
  submitInspection: (id: string, input: InspectionInput) => Promise<WorkOrder>;
  completeRepair: (id: string, notes: string) => Promise<WorkOrder>;
  updateAsset: (id: string, input: AssetEditInput) => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

interface LoadedState {
  assets: Asset[];
  networkSource: NetworkDataSource;
  networkError: string | null;
  backendStatus: BackendConnectionStatus;
  backendHealth: BackendHealthResponse | null;
  legacyIdMapping: Record<string, unknown> | null;
  villageMeta: typeof VILLAGE;
  bulletins: Bulletin[];
  villageReports: Report[];
  simulationReports: Report[];
  incidents: Incident[];
  workOrders: WorkOrder[];
  scenario: ScenarioDef | null;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LoadedState>({
    assets: [],
    networkSource: "demonstration",
    networkError: null,
    backendStatus: "checking",
    backendHealth: null,
    legacyIdMapping: null,
    villageMeta: VILLAGE,
    bulletins: [],
    villageReports: [],
    simulationReports: [],
    incidents: [],
    workOrders: [],
    scenario: null,
  });
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [focusAssetId, setFocusAssetId] = useState<string | null>(null);
  const [hydraulicResult, setHydraulicResult] = useState<HydraulicSimulationResult | null>(null);
  const loadCount = useRef(0);

  const checkBackend = useCallback(async () => {
    setState((prev) => ({ ...prev, backendStatus: "checking" }));
    try {
      const health = await checkBackendHealth();
      setState((prev) => ({
        ...prev,
        backendStatus: "connected",
        backendHealth: health,
      }));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Backend unavailable.";
      setState((prev) => ({
        ...prev,
        backendStatus: "unavailable",
        backendHealth: null,
        networkError: prev.networkSource === "demonstration" ? msg : prev.networkError,
      }));
    }
  }, []);

  const reload = useCallback(async () => {
    const run = ++loadCount.current;
    try {
      const scenarioId = await simulationService.getActiveScenarioId();
      const scenario = getScenario(scenarioId);

      const [
        healthResult,
        networkResult,
        bulletins,
        villageReports,
        workOrders,
        incidents,
        simulationReports,
      ] = await Promise.all([
        checkBackendHealth().then(
          (data) => ({ ok: true as const, data }),
          (err: unknown) => ({ ok: false as const, err }),
        ),
        fetchBackendNetwork().then(
          (data) => ({ ok: true as const, data }),
          (err: unknown) => ({ ok: false as const, err }),
        ),
        villageService.getBulletins(),
        reportService.listVillageReports(),
        workOrderService.listWorkOrders(),
        villageService.getIncidents(scenario?.id ?? null),
        scenario ? simulationService.getScenarioReports(scenario.id) : Promise.resolve([]),
      ]);

      if (run !== loadCount.current) return;

      let assets: Asset[];
      let networkSource: NetworkDataSource = "demonstration";
      let networkError: string | null = null;
      let legacyIdMapping: Record<string, unknown> | null = null;
      let villageMeta: typeof VILLAGE = VILLAGE;

      if (networkResult.ok && Array.isArray(networkResult.data.assets) && networkResult.data.assets.length > 0) {
        assets = assetService.mergeAssetOverrides(networkResult.data.assets);
        networkSource = "backend";
        legacyIdMapping = networkResult.data.legacy_id_mapping ?? null;
        if (networkResult.data.metadata) {
          villageMeta = {
            id: networkResult.data.metadata.id,
            name: networkResult.data.metadata.name,
            region: networkResult.data.metadata.region,
            households: networkResult.data.metadata.households,
            branches: networkResult.data.metadata.branches,
            centre: networkResult.data.metadata.centre,
          };
        }
      } else {
        assets = await assetService.listAssets();
        networkSource = "demonstration";
        networkError = networkResult.ok
          ? "Backend returned a network without full asset topology. Showing demonstration dataset."
          : networkResult.err instanceof Error
            ? networkResult.err.message
            : "FastAPI backend is unavailable. Showing demonstration dataset.";
      }

      const backendStatus: BackendConnectionStatus = healthResult.ok
        ? "connected"
        : networkSource === "demonstration"
          ? "unavailable"
          : "demonstration";

      setState({
        assets,
        networkSource,
        networkError,
        backendStatus,
        backendHealth: healthResult.ok ? healthResult.data : null,
        legacyIdMapping,
        villageMeta,
        bulletins,
        villageReports,
        simulationReports,
        incidents,
        workOrders,
        scenario: scenario ?? null,
      });
      setStatus("ready");
      setError(null);
    } catch (e) {
      if (run !== loadCount.current) return;
      setError(errorMessage(e, "Village data could not be loaded."));
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const mutate = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T> => {
      const result = await action();
      await reload();
      return result;
    },
    [reload],
  );

  const value = useMemo<DataContextValue>(() => {
    const dataset: DatasetLabel = state.scenario ? "simulation" : "village";
    return {
      status,
      error,
      village: state.villageMeta,
      assets: state.assets,
      networkSource: state.networkSource,
      networkError: state.networkError,
      backendStatus: state.backendStatus,
      backendHealth: state.backendHealth,
      legacyIdMapping: state.legacyIdMapping,
      hydraulicResult,
      setHydraulicResult,
      checkBackend,
      bulletins: state.bulletins,
      villageReports: state.villageReports,
      simulationReports: state.simulationReports,
      reports: state.scenario ? state.simulationReports : state.villageReports,
      incidents: state.incidents,
      workOrders: state.workOrders,
      scenario: state.scenario,
      dataset,
      focusAssetId,
      setFocusAssetId,
      reload,
      submitResidentReport: (input) => mutate(() => reportService.submitResidentReport(input)),
      setReportStatus: (id, s) => mutate(() => reportService.setReportStatus(id, s)),
      activateScenario: (id) => mutate(() => simulationService.activateScenario(id)),
      deactivateScenario: () => mutate(() => simulationService.deactivateScenario()),
      createWorkOrder: (input) => mutate(() => workOrderService.createWorkOrder(input)),
      assignWorkOrder: (id, a) => mutate(() => workOrderService.assignWorkOrder(id, a)),
      setWorkPriority: (id, p) => mutate(() => workOrderService.setWorkPriority(id, p)),
      submitInspection: (id, input) => mutate(() => workOrderService.submitInspection(id, input)),
      completeRepair: (id, notes) => mutate(() => workOrderService.completeRepair(id, notes)),
      updateAsset: (id, input) => mutate(() => assetService.updateAsset(id, input)),
    };
  }, [status, error, state, focusAssetId, hydraulicResult, checkBackend, reload, mutate]);

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside DataProvider");
  return ctx;
}

export type { InstallationType, Insulation, Symptom };
