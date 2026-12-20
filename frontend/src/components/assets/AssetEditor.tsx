"use client";

import { useState } from "react";
import type { Asset, Insulation, InstallationType } from "@/types";
import { useData } from "@/context/DataContext";
import { useUi } from "@/context/UiContext";
import { Button, Field, cx, inputClass } from "@/components/common/ui";
import { validateAssetEdit } from "@/services/assetService";
import { errorMessage } from "@/services/api";
import { cleanErrors, type FieldErrors } from "@/utils/validation";

const INSULATION: Insulation[] = ["None", "Partial", "Insulated"];
const INSTALLATION: InstallationType[] = ["Buried", "Partially exposed", "Exposed"];

/**
 * Editable physical record for pipelines. Other asset types expose only notes,
 * because their physical attributes are not recorded in this register.
 */
export default function AssetEditor({ asset, canEdit }: { asset: Asset; canEdit: boolean }) {
  const data = useData();
  const { toast } = useUi();
  const isPipe = asset.type === "pipeline";
  const [values, setValues] = useState({
    material: asset.material ?? "",
    installYear: asset.installYear ? String(asset.installYear) : "",
    elevationM: String(asset.elevationM),
    insulation: (asset.insulation ?? "None") as Insulation,
    exposure: (asset.exposure ?? "Buried") as InstallationType,
    burialDepthCm: asset.burialDepthCm !== null ? String(asset.burialDepthCm) : "",
    notes: asset.notes,
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const exposed = values.exposure === "Exposed";

  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) return;
    const checks = isPipe
      ? validateAssetEdit({ ...values, exposure: values.exposure })
      : { notes: validateAssetEdit({ ...values, material: "ok", installYear: "2000", elevationM: "2000", burialDepthCm: "0", exposure: "Buried" }).notes };
    const next = cleanErrors(checks);
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    try {
      await data.updateAsset(asset.id, {
        material: values.material,
        installYear: Number(values.installYear),
        elevationM: Number(values.elevationM),
        insulation: values.insulation,
        exposure: values.exposure,
        burialDepthCm: exposed ? null : Number(values.burialDepthCm),
        notes: values.notes,
      });
      toast(`${asset.id} record saved.`, "success");
    } catch (err) {
      toast(errorMessage(err), "error");
    } finally {
      setSaving(false);
    }
  };

  if (!canEdit) {
    return (
      <p className="rounded-md bg-canvas p-3 text-sm text-muted">
        Read-only for field technicians. Ask the operator to change this record.
      </p>
    );
  }

  return (
    <form noValidate onSubmit={save} className="space-y-4" aria-label={`Edit ${asset.id}`}>
      {isPipe ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Material" htmlFor="ae-material" error={errors.material}>
              <input id="ae-material" className={inputClass} value={values.material} onChange={set("material")} aria-invalid={!!errors.material} />
            </Field>
            <Field label="Installation year" htmlFor="ae-year" error={errors.installYear}>
              <input id="ae-year" inputMode="numeric" className={inputClass} value={values.installYear} onChange={set("installYear")} aria-invalid={!!errors.installYear} />
            </Field>
            <Field label="Elevation (m)" htmlFor="ae-elev" error={errors.elevationM}>
              <input id="ae-elev" inputMode="numeric" className={inputClass} value={values.elevationM} onChange={set("elevationM")} aria-invalid={!!errors.elevationM} />
            </Field>
            <Field label="Insulation" htmlFor="ae-insulation">
              <select id="ae-insulation" className={inputClass} value={values.insulation} onChange={set("insulation")}>
                {INSULATION.map((i) => <option key={i} value={i}>{i}</option>)}
              </select>
            </Field>
            <Field label="Installation" htmlFor="ae-exposure">
              <select id="ae-exposure" className={inputClass} value={values.exposure} onChange={set("exposure")}>
                {INSTALLATION.map((i) => <option key={i} value={i}>{i}</option>)}
              </select>
            </Field>
            <Field label="Burial depth (cm)" htmlFor="ae-burial" error={errors.burialDepthCm} hint={exposed ? "Not applicable to exposed pipe." : undefined}>
              <input id="ae-burial" inputMode="numeric" disabled={exposed} className={cx(inputClass)} value={exposed ? "" : values.burialDepthCm} onChange={set("burialDepthCm")} aria-invalid={!!errors.burialDepthCm} />
            </Field>
          </div>
        </>
      ) : (
        <p className="text-sm text-muted">Physical attributes are recorded for pipelines only. Notes can be updated for any asset.</p>
      )}
      <Field label="Notes" htmlFor="ae-notes" error={errors.notes} hint="Up to 240 characters.">
        <textarea id="ae-notes" rows={3} className={cx(inputClass, "h-auto py-2")} value={values.notes} onChange={set("notes")} aria-invalid={!!errors.notes} />
      </Field>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" onClick={() => setValues({
          material: asset.material ?? "",
          installYear: asset.installYear ? String(asset.installYear) : "",
          elevationM: String(asset.elevationM),
          insulation: (asset.insulation ?? "None") as Insulation,
          exposure: (asset.exposure ?? "Buried") as InstallationType,
          burialDepthCm: asset.burialDepthCm !== null ? String(asset.burialDepthCm) : "",
          notes: asset.notes,
        })}>Reset</Button>
        <Button type="submit" variant="primary" disabled={saving}>{saving ? "Saving…" : "Save record"}</Button>
      </div>
    </form>
  );
}
