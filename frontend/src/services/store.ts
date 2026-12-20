import type { Asset, Report, ReportStatus, WorkOrder } from "@/types";

/**
 * Browser-persisted demonstration store. It holds only user-generated changes
 * made in this browser. Seed data lives in src/data and is never mutated.
 */
const KEY = "frostline.demo-store.v1";

export interface DemoStore {
  residentReports: Report[];
  reportStatus: Record<string, ReportStatus>;
  workOrders: WorkOrder[] | null;
  assetOverrides: Record<string, Partial<Asset>>;
  scenarioId: string | null;
}

const EMPTY: DemoStore = {
  residentReports: [],
  reportStatus: {},
  workOrders: null,
  assetOverrides: {},
  scenarioId: null,
};

export function readStore(): DemoStore {
  if (typeof window === "undefined") return { ...EMPTY };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...EMPTY };
    return { ...EMPTY, ...(JSON.parse(raw) as Partial<DemoStore>) };
  } catch {
    return { ...EMPTY };
  }
}

export function writeStore(patch: Partial<DemoStore>): DemoStore {
  const next = { ...readStore(), ...patch };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Storage may be full or disabled. The in-memory result is still returned.
    }
  }
  return next;
}
