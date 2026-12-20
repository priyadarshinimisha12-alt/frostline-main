import type { Asset, Insulation, InstallationType } from "@/types";
import { SEED_ASSETS } from "@/data/himadri";
import { requireNumber, requireText } from "@/utils/validation";
import { readStore, writeStore } from "./store";
import { wait } from "./api";

export interface AssetEditInput {
  material: string;
  installYear: number;
  elevationM: number;
  insulation: Insulation;
  exposure: InstallationType;
  burialDepthCm: number | null;
  notes: string;
}

/** Validation rules shared by the form and the service. */
export function validateAssetEdit(values: {
  material: string;
  installYear: string;
  elevationM: string;
  burialDepthCm: string;
  notes: string;
  exposure: InstallationType;
}): Record<string, string | null> {
  const year = new Date().getFullYear();
  return {
    material: requireText(values.material, "Material", 2, 60),
    installYear: requireNumber(values.installYear, "Installation year", 1950, year),
    elevationM: requireNumber(values.elevationM, "Elevation", 1500, 5000),
    burialDepthCm:
      values.exposure === "Exposed" ? null : requireNumber(values.burialDepthCm, "Burial depth", 0, 300),
    notes: requireText(values.notes, "Notes", 0, 240),
  };
}

export function mergeAssetOverrides(assets: Asset[]): Asset[] {
  const overrides = readStore().assetOverrides;
  return assets.map((asset) => (overrides[asset.id] ? { ...asset, ...overrides[asset.id] } : asset));
}

export async function listAssets(): Promise<Asset[]> {
  await wait();
  return mergeAssetOverrides(SEED_ASSETS);
}

export async function updateAsset(id: string, input: AssetEditInput): Promise<void> {
  await wait(200);
  const base = SEED_ASSETS.find((a) => a.id === id);
  if (!base) throw new Error("Asset not found.");
  const isPipe = base.type === "pipeline";
  const patch: Partial<Asset> = { notes: input.notes.trim() };
  if (isPipe) {
    patch.material = input.material.trim();
    patch.installYear = input.installYear;
    patch.elevationM = input.elevationM;
    patch.insulation = input.insulation;
    patch.exposure = input.exposure;
    patch.burialDepthCm = input.exposure === "Exposed" ? null : input.burialDepthCm;
  }
  const store = readStore();
  writeStore({ assetOverrides: { ...store.assetOverrides, [id]: { ...store.assetOverrides[id], ...patch } } });
}
