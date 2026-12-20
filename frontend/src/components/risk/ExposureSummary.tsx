import type { ExposureAssessment } from "@/types";
import { cx } from "@/components/common/ui";

const CLASS_LABEL: Record<ExposureAssessment["class"], string> = {
  low: "Low relative exposure",
  moderate: "Moderate relative exposure",
  high: "High relative exposure",
};

const CLASS_BAR: Record<ExposureAssessment["class"], string> = {
  low: "bg-warm-grey",
  moderate: "bg-terracotta",
  high: "bg-critical",
};

/**
 * Shows the recorded factors behind a winter exposure classification.
 * The index is relative and built only from recorded characteristics.
 */
export default function ExposureSummary({ assessment, className }: { assessment: ExposureAssessment; className?: string }) {
  return (
    <div className={cx("space-y-3", className)}>
      <div>
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-medium text-ink">{CLASS_LABEL[assessment.class]}</p>
          <p className="text-sm tabular-nums text-muted">
            <span className="font-semibold text-ink">{assessment.index}</span> / 100
          </p>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line" role="img" aria-label={`Exposure index ${assessment.index} of 100`}>
          <div className={cx("h-full rounded-full", CLASS_BAR[assessment.class])} style={{ width: `${assessment.index}%` }} />
        </div>
      </div>
      {assessment.factors.length > 0 ? (
        <table className="w-full text-sm">
          <caption className="sr-only">Recorded exposure factors</caption>
          <thead>
            <tr className="text-left text-xs text-muted">
              <th scope="col" className="pb-1.5 font-medium">Factor</th>
              <th scope="col" className="pb-1.5 font-medium">Recorded value</th>
              <th scope="col" className="pb-1.5 text-right font-medium">Points</th>
            </tr>
          </thead>
          <tbody>
            {assessment.factors.map((f) => (
              <tr key={f.label} className="border-t border-line">
                <td className="py-2 pr-2 text-ink">{f.label}</td>
                <td className="py-2 pr-2 text-muted">{f.value}</td>
                <td className="py-2 text-right tabular-nums text-ink">{f.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="text-sm text-muted">No exposure characteristics are recorded for this asset.</p>
      )}
      <p className="text-xs leading-relaxed text-muted">
        A relative index from recorded characteristics. It is not a temperature, a freezing measurement, or a probability of failure.
      </p>
    </div>
  );
}
