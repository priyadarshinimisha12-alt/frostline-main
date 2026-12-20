import type {
  Asset,
  BackendExposureLevel,
  BackendHealthResponse,
  BackendInsulationStatus,
  BackendNetworkResponse,
  HydraulicSimulationRequest,
  HydraulicSimulationResult,
  ResponseComparisonResult,
  WinterRiskRequest,
  WinterRiskResult,
} from "@/types";

/**
 * Dedicated client for the FastAPI / WNTR hydraulic backend via the Next.js
 * server-side proxy at /api/backend/*.
 *
 * The browser never talks directly to FROSTLINE_BACKEND_URL and no backend
 * secrets or internal URLs are exposed via NEXT_PUBLIC_* env vars.
 */
const PROXY_BASE = "/api/backend";

export class BackendApiError extends Error {
  status: number;
  code: string;
  detail?: unknown;

  constructor(message: string, status: number, code = "backend_error", detail?: unknown) {
    super(message);
    this.name = "BackendApiError";
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

async function requestJson<T>(
  path: string,
  options?: { method?: "GET" | "POST"; body?: unknown; timeoutMs?: number },
): Promise<T> {
  const method = options?.method ?? "GET";
  const timeoutMs = options?.timeoutMs ?? 32000;

  let response: Response;
  try {
    response = await fetch(`${PROXY_BASE}/${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(options?.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
      throw new BackendApiError("Request to the hydraulic backend timed out.", 504, "client_timeout");
    }
    throw new BackendApiError("Unable to reach the FROSTLINE proxy endpoint.", 503, "network_error");
  }

  let data: unknown = null;
  try {
    const text = await response.text();
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new BackendApiError("Received an invalid JSON response from the server.", 502, "invalid_json");
  }

  if (!response.ok) {
    const errObj = (data && typeof data === "object" ? data : {}) as {
      error?: string;
      detail?: unknown;
      code?: string;
    };
    const msg =
      typeof errObj.error === "string"
        ? errObj.error
        : typeof errObj.detail === "string"
          ? errObj.detail
          : `Backend request failed (HTTP ${response.status}).`;
    throw new BackendApiError(msg, response.status, errObj.code ?? `http_${response.status}`, errObj.detail);
  }

  return data as T;
}

export function checkBackendHealth(): Promise<BackendHealthResponse> {
  return requestJson<BackendHealthResponse>("health", { method: "GET", timeoutMs: 6000 });
}

export function fetchBackendNetwork(): Promise<BackendNetworkResponse> {
  return requestJson<BackendNetworkResponse>("network", { method: "GET", timeoutMs: 12000 });
}

export function runHydraulicSimulation(
  payload: HydraulicSimulationRequest,
): Promise<HydraulicSimulationResult> {
  return requestJson<HydraulicSimulationResult>("simulate", {
    method: "POST",
    body: payload,
    timeoutMs: 32000,
  });
}

export function calculateBackendWinterRisk(
  payload: WinterRiskRequest,
): Promise<WinterRiskResult> {
  return requestJson<WinterRiskResult>("winter-risk", {
    method: "POST",
    body: payload,
    timeoutMs: 12000,
  });
}

export function fetchResponseComparison(options?: {
  targetPipeline?: string;
  incidentFactor?: number;
}): Promise<ResponseComparisonResult> {
  const params = new URLSearchParams();
  if (options?.targetPipeline) params.set("target_pipeline", options.targetPipeline);
  if (options?.incidentFactor !== undefined) {
    params.set("incident_factor", String(options.incidentFactor));
  }
  const query = params.toString();
  return requestJson<ResponseComparisonResult>(
    query ? `response-comparison?${query}` : "response-comparison",
    { method: "GET", timeoutMs: 32000 },
  );
}

/**
 * Explicit adapter mapping frontend pipeline Asset metadata into the
 * FastAPI /api/v1/winter-risk request contract.
 */
export function mapAssetToWinterRiskInputs(asset: Asset): {
  exposure_level: BackendExposureLevel;
  insulation_status: BackendInsulationStatus;
  mappingNotes: string[];
} {
  const notes: string[] = [];

  let exposure_level: BackendExposureLevel = "low";
  if (asset.exposure === "Exposed") {
    exposure_level = "high";
  } else if (asset.exposure === "Partially exposed") {
    exposure_level = "medium";
  } else if (asset.exposure === "Buried") {
    if (asset.burialDepthCm !== null && asset.burialDepthCm < 50) {
      exposure_level = "medium";
      notes.push(`Buried shallowly (${asset.burialDepthCm} cm < 50 cm), mapped to 'medium' exposure.`);
    } else {
      exposure_level = "low";
    }
  } else {
    exposure_level = "medium";
    notes.push("Exposure metadata missing on asset; defaulted to 'medium'.");
  }

  let insulation_status: BackendInsulationStatus = "uninsulated";
  if (asset.insulation === "Insulated") {
    insulation_status = "insulated";
  } else if (asset.insulation === "Partial") {
    insulation_status = "partial";
  } else if (asset.insulation === "None") {
    insulation_status = "uninsulated";
  } else {
    notes.push("Insulation metadata missing on asset; mapped to 'uninsulated'.");
  }

  return { exposure_level, insulation_status, mappingNotes: notes };
}
