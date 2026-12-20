import { NextResponse } from "next/server";
import { runDiagnosis, type DiagnosisRequest } from "@/engine/faultLocalisation";

/**
 * POST /api/v1/diagnosis/analyze
 *
 * Production deployment: set FROSTLINE_ENGINE_URL to the API Gateway route that
 * fronts the Python fault-localisation engine on AWS Lambda. The request is
 * forwarded unchanged, and the engine's own response is returned.
 *
 * Without that variable, the same deterministic engine runs here and every
 * response is labelled as a demonstration result.
 */
export const dynamic = "force-dynamic";

const MAX_ASSETS = 2000;
const MAX_REPORTS = 5000;

function parseRequest(body: unknown): DiagnosisRequest | string {
  if (!body || typeof body !== "object") return "Request body must be a JSON object.";
  const b = body as Record<string, unknown>;
  if (!Array.isArray(b.assets) || b.assets.length > MAX_ASSETS) return "assets must be an array of network assets.";
  if (!Array.isArray(b.reports) || b.reports.length > MAX_REPORTS) return "reports must be an array of household reports.";
  const window = b.window as { from?: unknown; to?: unknown } | undefined;
  if (!window || typeof window.from !== "string" || typeof window.to !== "string") {
    return "window must contain ISO timestamps 'from' and 'to'.";
  }
  if (Number.isNaN(Date.parse(window.from)) || Number.isNaN(Date.parse(window.to))) {
    return "window timestamps are not valid dates.";
  }
  return {
    assets: b.assets as DiagnosisRequest["assets"],
    reports: b.reports as DiagnosisRequest["reports"],
    window: { from: window.from, to: window.to },
    scenarioId: typeof b.scenarioId === "string" ? b.scenarioId : null,
  };
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const parsed = parseRequest(body);
  if (typeof parsed === "string") {
    return NextResponse.json({ error: parsed }, { status: 422 });
  }

  const engineUrl = process.env.FROSTLINE_ENGINE_URL;
  if (engineUrl) {
    try {
      const upstream = await fetch(engineUrl, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(parsed),
        signal: AbortSignal.timeout(20000),
      });
      if (!upstream.ok) throw new Error(`Engine responded with ${upstream.status}`);
      return NextResponse.json(await upstream.json());
    } catch {
      return NextResponse.json(
        { error: "The fault-localisation service is unavailable. Showing demonstration mode instead." },
        { status: 503 },
      );
    }
  }

  return NextResponse.json(runDiagnosis(parsed));
}
