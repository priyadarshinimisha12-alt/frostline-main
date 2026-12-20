import type { Asset, ExposureAssessment, ExposureFactor } from "@/types";

/**
 * Relative winter exposure index for recorded infrastructure characteristics.
 * This is NOT a temperature, a freezing measurement or a probability of
 * failure. It is a transparent, additive score (0-100) built from recorded
 * attributes so operators can see exactly why an asset was classified.
 */
export function computeExposure(asset: Asset): ExposureAssessment {
  const factors: ExposureFactor[] = [];
  let points = 0;
  const add = (label: string, value: string, pts: number) => {
    factors.push({ label, value, points: pts });
    points += pts;
  };

  if (asset.exposure === "Exposed") add("Installation", "Exposed above ground", 35);
  else if (asset.exposure === "Partially exposed") add("Installation", "Partially exposed", 20);
  else if (asset.exposure === "Buried") add("Installation", "Buried", 0);

  if (asset.burialDepthCm !== null && asset.exposure !== "Exposed") {
    const cm = asset.burialDepthCm;
    if (cm < 45) add("Burial depth", `${cm} cm (shallow)`, 20);
    else if (cm < 75) add("Burial depth", `${cm} cm (moderate)`, 8);
    else add("Burial depth", `${cm} cm (deep)`, 0);
  }

  if (asset.insulation === "None") add("Insulation", "None recorded", 25);
  else if (asset.insulation === "Partial") add("Insulation", "Partial", 12);
  else if (asset.insulation === "Insulated") add("Insulation", "Insulated", 0);

  if (asset.material) {
    if (/galvan/i.test(asset.material)) add("Material", `${asset.material}`, 8);
    else if (/pvc/i.test(asset.material)) add("Material", `${asset.material} (brittle in deep cold)`, 6);
    else add("Material", asset.material, 0);
  }

  if (asset.elevationM >= 3000) add("Elevation", `${asset.elevationM.toLocaleString("en-IN")} m (high)`, 15);
  else if (asset.elevationM >= 2500) add("Elevation", `${asset.elevationM.toLocaleString("en-IN")} m`, 8);
  else add("Elevation", `${asset.elevationM.toLocaleString("en-IN")} m`, 0);

  const index = Math.min(100, points);
  const cls: ExposureAssessment["class"] = index >= 55 ? "high" : index >= 30 ? "moderate" : "low";
  return { index, class: cls, factors };
}
