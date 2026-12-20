import { NextRequest, NextResponse } from "next/server";

/**
 * Server-side proxy between the Next.js frontend and the FastAPI hydraulic backend.
 *
 * Security & reliability guarantees:
 * - Uses server-only FROSTLINE_BACKEND_URL (never NEXT_PUBLIC_*).
 * - Strict allowlist of backend routes and HTTP methods (no arbitrary URL forwarding).
 * - Preserves backend HTTP status codes and returns structured JSON errors on failure.
 * - Enforces request timeouts via AbortSignal.
 *
 * Note: The TypeScript fault-localisation endpoint (/api/v1/diagnosis/analyze)
 * remains separate and independent of this proxy.
 */
export const dynamic = "force-dynamic";

interface RouteRule {
  targetPath: string;
  methods: readonly string[];
  allowQueryParams?: readonly string[];
  timeoutMs: number;
}

const ALLOWLIST: Record<string, RouteRule> = {
  health: {
    targetPath: "/",
    methods: ["GET"],
    timeoutMs: 5000,
  },
  network: {
    targetPath: "/api/v1/network",
    methods: ["GET"],
    timeoutMs: 10000,
  },
  simulate: {
    targetPath: "/api/v1/simulate",
    methods: ["POST"],
    timeoutMs: 30000,
  },
  "winter-risk": {
    targetPath: "/api/v1/winter-risk",
    methods: ["POST"],
    timeoutMs: 10000,
  },
  "response-comparison": {
    targetPath: "/api/v1/response-comparison",
    methods: ["GET"],
    allowQueryParams: ["target_pipeline", "incident_factor"],
    timeoutMs: 30000,
  },
};

function resolveBackendBaseUrl(): string | null {
  const configured = process.env.FROSTLINE_BACKEND_URL?.trim();
  if (!configured) {
    // Safe local development default; never expose env vars to the client.
    return "http://127.0.0.1:8000";
  }
  try {
    const parsed = new URL(configured);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.origin + parsed.pathname.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

function errorJson(error: string, code: string, status: number, detail?: unknown) {
  return NextResponse.json(
    {
      error,
      code,
      ...(detail !== undefined ? { detail } : {}),
    },
    { status },
  );
}

async function handleProxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  if (!Array.isArray(path) || path.length === 0) {
    return errorJson("Backend route path is required.", "invalid_path", 400);
  }

  const routeKey = path.join("/");
  const rule = ALLOWLIST[routeKey];
  if (!rule) {
    return errorJson(
      `Backend route '${routeKey}' is not permitted through the proxy.`,
      "route_not_allowed",
      404,
    );
  }

  if (!rule.methods.includes(request.method)) {
    return errorJson(
      `Method ${request.method} is not allowed for '${routeKey}'.`,
      "method_not_allowed",
      405,
    );
  }

  const baseUrl = resolveBackendBaseUrl();
  if (!baseUrl) {
    return errorJson(
      "Server configuration error: FROSTLINE_BACKEND_URL is invalid.",
      "invalid_backend_config",
      500,
    );
  }

  const targetUrl = new URL(`${baseUrl}${rule.targetPath}`);
  if (rule.allowQueryParams && request.nextUrl.searchParams.size > 0) {
    for (const param of rule.allowQueryParams) {
      const value = request.nextUrl.searchParams.get(param);
      if (value !== null && value !== "") {
        targetUrl.searchParams.set(param, value);
      }
    }
  }

  const init: RequestInit = {
    method: request.method,
    headers: {
      Accept: "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(rule.timeoutMs),
  };

  if (request.method === "POST") {
    let rawBody: string;
    try {
      rawBody = await request.text();
      if (!rawBody.trim()) {
        return errorJson("Request body must be valid JSON.", "invalid_json", 400);
      }
      JSON.parse(rawBody);
    } catch {
      return errorJson("Request body must be valid JSON.", "invalid_json", 400);
    }
    init.headers = {
      Accept: "application/json",
      "Content-Type": "application/json",
    };
    init.body = rawBody;
  }

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl.toString(), init);
  } catch (err) {
    if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
      return errorJson(
        "The FROSTLINE hydraulic backend timed out while processing the request.",
        "backend_timeout",
        504,
      );
    }
    return errorJson(
      "The FROSTLINE hydraulic backend is currently unavailable.",
      "backend_unavailable",
      503,
    );
  }

  let responseText: string;
  try {
    responseText = await upstream.text();
  } catch {
    return errorJson(
      "Failed to read response from the hydraulic backend.",
      "backend_read_error",
      502,
    );
  }

  let parsedBody: unknown;
  try {
    parsedBody = responseText ? JSON.parse(responseText) : null;
  } catch {
    return errorJson(
      "The hydraulic backend returned an invalid JSON response.",
      "invalid_backend_json",
      502,
    );
  }

  return NextResponse.json(parsedBody, { status: upstream.status });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  return handleProxy(request, context);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  return handleProxy(request, context);
}
