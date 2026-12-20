"use client";

import { useEffect, useState } from "react";
import { PlayCircle, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { Button, Card, PageHeader, SectionHeading } from "@/components/common/ui";
import { getOnboardingState, setOnboardingState } from "@/services/authService";
import { TOUR_STEPS } from "@/constants/tours";
import type { OnboardingState } from "@/services/authService";

const STATE_LABEL: Record<OnboardingState | "none", string> = {
  completed: "Completed",
  skipped: "Skipped",
  none: "Not started",
};

export default function HelpPage() {
  const { user } = useAuth();
  const { replayTour, promptTour } = useUi();
  const [state, setState] = useState<OnboardingState | "none">("none");

  useEffect(() => {
    if (user) setState(getOnboardingState(user.role) ?? "none");
  }, [user]);

  if (!user) return null;
  const steps = TOUR_STEPS[user.role];

  const restart = () => {
    setOnboardingState(user.role, null);
    setState("none");
    promptTour(user.role);
  };

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Support"
        title="Help & Tutorials"
        description="Replay the guided tour, learn how FROSTLINE ranks evidence and understand what the system can and cannot tell you."
      />

      <Card className="flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl">
          <h2 className="text-base font-semibold text-ink">Product tour</h2>
          <p className="mt-1 text-sm text-muted">
            A {steps.length}-step walkthrough of the {user.role === "operator" ? "operator dashboard" : user.role === "resident" ? "resident portal" : "technician workspace"}. Status: <span className="font-medium text-ink">{STATE_LABEL[state]}</span>.
          </p>
          <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted">
            {steps.map((s) => (
              <li key={s.id}>{s.title}</li>
            ))}
          </ol>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => replayTour(user.role)} icon={<PlayCircle className="h-4 w-4" />}>
            Replay Product Tour
          </Button>
          <Button onClick={restart} icon={<Sparkles className="h-4 w-4" />}>
            Show welcome again
          </Button>
        </div>
      </Card>

      <section aria-labelledby="ranking-heading" className="space-y-4">
        <SectionHeading id="ranking-heading" title="How candidates are ranked" />
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-ink">Ranking score</h3>
            <p className="mt-2 text-sm text-muted">Orders candidate segments against each other for a given analysis window. It is never a probability.</p>
          </Card>
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-ink">Evidence strength</h3>
            <p className="mt-2 text-sm text-muted">Low, medium or high. Reflects how well verified reports fit the segment and how few contrary reports exist.</p>
          </Card>
          <Card className="p-5">
            <h3 className="text-sm font-semibold text-ink">Winter exposure</h3>
            <p className="mt-2 text-sm text-muted">A relative index from recorded pipe characteristics. It is not a temperature and not a freezing event.</p>
          </Card>
        </div>
      </section>

      <section aria-labelledby="limits-heading" className="space-y-4">
        <SectionHeading id="limits-heading" title="What FROSTLINE cannot tell you" />
        <Card className="space-y-3 p-5 text-sm text-muted">
          <p>FROSTLINE does not detect frozen pipes, measure pipe temperature or confirm a freezing event. It has no live weather feed in this build.</p>
          <p>Every candidate is a probable location for a field team to inspect. Confirm the condition on site before any repair decision.</p>
          <p>Simulated reports are labelled SIMULATED and are kept separate from village records. The demonstration village Himadri-01 is fictional.</p>
        </Card>
      </section>
    </div>
  );
}
