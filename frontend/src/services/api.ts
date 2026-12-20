import axios, { AxiosError } from "axios";

/**
 * Shared HTTP client. Configure the real backend with NEXT_PUBLIC_API_BASE_URL.
 * When unset, the app talks to its own route handlers under /api/v1.
 */
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "/api/v1";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  headers: { Accept: "application/json" },
});

/** Small latency so loading states behave as they would against a real API. */
export function wait(ms = 120): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isNetworkFailure(error: unknown): boolean {
  return error instanceof AxiosError && (!error.response || error.response.status >= 500);
}

export function errorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as { error?: string } | undefined;
    return data?.error ?? (error.response ? fallback : "The FROSTLINE service is not reachable.");
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
