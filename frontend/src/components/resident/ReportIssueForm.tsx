"use client";

import { useState } from "react";
import { CircleCheck } from "lucide-react";
import type { Report, Symptom } from "@/types";
import { useData } from "@/context/DataContext";
import { Button, Field, cx, inputClass } from "@/components/common/ui";
import { errorMessage } from "@/services/api";
import { requireText } from "@/utils/validation";
import { formatDateTime } from "@/utils/format";

const ISSUES: { value: Exclude<Symptom, "normal_flow">; title: string; hint: string }[] = [
  { value: "no_water", title: "No water is coming out", hint: "Your taps are dry." },
  { value: "low_pressure", title: "Water is very weak", hint: "Taps run slowly or only a trickle comes out." },
  { value: "visible_leak", title: "Water is leaking", hint: "You can see wet ground, a drip or a burst pipe." },
];

const HOUSEHOLD_PATTERN = /^HH-[A-E]\d{2}$/;

interface ReportIssueFormProps {
  registeredHousehold: string;
  onDone: () => void;
}

export default function ReportIssueForm({ registeredHousehold, onDone }: ReportIssueFormProps) {
  const data = useData();
  const [householdId, setHouseholdId] = useState(registeredHousehold);
  const [symptom, setSymptom] = useState<Exclude<Symptom, "normal_flow"> | "">("");
  const [description, setDescription] = useState("");
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<Report | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const validate = () => {
    const next: Record<string, string> = {};
    const hh = householdId.trim().toUpperCase();
    if (!HOUSEHOLD_PATTERN.test(hh)) next.householdId = "Enter your household ID as shown on your registration, for example HH-C03.";
    else if (hh !== registeredHousehold) next.householdId = "This is not the household registered to your account.";
    if (!symptom) next.symptom = "Choose the problem you are seeing.";
    const desc = requireText(description, "Description", 0, 500);
    if (desc) next.description = desc;
    return next;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    setFormError(null);
    if (Object.keys(next).length || !symptom) return;
    setSubmitting(true);
    try {
      const report = await data.submitResidentReport({
        householdId: householdId.trim().toUpperCase(),
        symptom,
        description,
        hasPhoto: !!photoName,
      });
      setSubmitted(report);
    } catch (err) {
      setFormError(errorMessage(err, "Your report could not be sent. Please try again."));
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="space-y-5 text-center sm:text-left" role="status">
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-stable/[0.12] text-stable sm:mx-0" aria-hidden="true">
          <CircleCheck className="h-6 w-6" />
        </span>
        <div>
          <h3 className="text-lg font-semibold text-ink">Thank you. Your report was received.</h3>
          <p className="mt-1 text-sm text-muted">Reference <span className="font-mono text-ink">{submitted.id}</span> · {formatDateTime(submitted.submittedAt)}</p>
        </div>
        <div className="rounded-md bg-canvas p-4 text-left text-sm text-ink">
          <p className="font-medium">What happens next</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted">
            <li>The water committee checks your report.</li>
            <li>Its status changes to verified or the team will contact you.</li>
            <li>You can follow it under My reports.</li>
          </ol>
        </div>
        <div className="flex justify-end">
          <Button variant="primary" onClick={onDone}>Done</Button>
        </div>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={submit} className="space-y-7" aria-label="Report an issue">
      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-ink"><span className="text-muted">1.</span> Your household</legend>
        <Field label="Household ID" htmlFor="rf-household" error={errors.householdId} hint="Printed on your water card or registration slip.">
          <input
            id="rf-household"
            className={cx(inputClass, "font-mono uppercase")}
            value={householdId}
            onChange={(e) => setHouseholdId(e.target.value)}
            aria-invalid={!!errors.householdId}
            autoComplete="off"
          />
        </Field>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-ink"><span className="text-muted">2.</span> What is happening?</legend>
        <div className="grid gap-2" role="radiogroup" aria-invalid={!!errors.symptom}>
          {ISSUES.map((issue) => {
            const on = symptom === issue.value;
            return (
              <label
                key={issue.value}
                className={cx(
                  "flex cursor-pointer items-start gap-3 rounded-md border p-3.5 transition-colors hover:bg-canvas",
                  on ? "border-navy bg-canvas" : "border-line bg-surface",
                )}
              >
                <input
                  type="radio"
                  name="symptom"
                  value={issue.value}
                  checked={on}
                  onChange={() => setSymptom(issue.value)}
                  className="mt-1 h-4 w-4 accent-navy"
                />
                <span>
                  <span className="block text-sm font-medium text-ink">{issue.title}</span>
                  <span className="block text-sm text-muted">{issue.hint}</span>
                </span>
              </label>
            );
          })}
        </div>
        {errors.symptom && <p className="text-xs text-critical">{errors.symptom}</p>}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-ink"><span className="text-muted">3.</span> Anything else? <span className="font-normal text-muted">(optional)</span></legend>
        <Field label="Description" htmlFor="rf-description" error={errors.description} hint={`${description.length}/500 characters`}>
          <textarea
            id="rf-description"
            rows={3}
            className={cx(inputClass, "h-auto py-2")}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="For example: the tap has been weak since this morning."
          />
        </Field>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-ink"><span className="text-muted">4.</span> Photo <span className="font-normal text-muted">(optional)</span></legend>
        <input
          id="rf-photo"
          type="file"
          accept="image/*"
          aria-label="Add a photo"
          onChange={(e) => setPhotoName(e.target.files?.[0]?.name ?? null)}
          className="block w-full text-sm text-muted file:mr-3 file:rounded-md file:border file:border-line file:bg-surface file:px-3 file:py-2 file:text-sm file:font-medium file:text-ink hover:file:bg-canvas"
        />
        {photoName && <p className="text-xs text-muted">Selected: {photoName}. It is attached to your report.</p>}
      </fieldset>

      {formError && <p role="alert" className="rounded-md bg-critical/[0.07] p-3 text-sm text-critical">{formError}</p>}

      <div className="flex flex-col-reverse gap-2 border-t border-line pt-5 sm:flex-row sm:justify-end">
        <Button type="button" onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? "Sending…" : "Send report"}
        </Button>
      </div>
    </form>
  );
}
