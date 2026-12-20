"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { Button, Modal } from "@/components/common/ui";
import { TOUR_STEPS, TOUR_TITLE } from "@/constants/tours";

const CARD_WIDTH = 340;
const CARD_HEIGHT_ESTIMATE = 240;

/**
 * Lightweight guided tour. It highlights real elements by data-tour selectors,
 * moves between pages when a step requires it, and can always be dismissed.
 */
export default function TourOverlay() {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const { tour, startTour, dismissPrompt, nextStep, prevStep, closeTour } = useUi();
  const role = tour.role;
  const steps = role ? TOUR_STEPS[role] : [];
  const step = tour.status === "running" ? steps[tour.stepIndex] : undefined;
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [viewport, setViewport] = useState({ w: 1280, h: 800 });
  const cardRef = useRef<HTMLDivElement>(null);
  const onRoute = !!step && pathname === step.route;

  // Move to the page required by the current step.
  useEffect(() => {
    if (step && pathname !== step.route) router.push(step.route);
  }, [step, pathname, router]);

  // Locate the target element (poll briefly while the page renders), then track it.
  useEffect(() => {
    if (!step || !onRoute) return;
    let attempts = 0;
    let timer: number | undefined;
    let cancelled = false;

    const measure = () => {
      const el = document.querySelector<HTMLElement>(step.target);
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      setRect(el ? el.getBoundingClientRect() : null);
      return el;
    };

    const locate = () => {
      if (cancelled) return;
      const el = document.querySelector<HTMLElement>(step.target);
      if (el) {
        el.scrollIntoView({ block: window.innerWidth < 640 ? "start" : "center", behavior: "smooth" });
        measure();
      } else if (attempts++ < 30) {
        timer = window.setTimeout(locate, 100);
      } else {
        setRect(null);
      }
    };
    locate();

    const onChange = () => measure();
    window.addEventListener("resize", onChange);
    window.addEventListener("scroll", onChange, true);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener("resize", onChange);
      window.removeEventListener("scroll", onChange, true);
    };
  }, [step, onRoute]);

  // Keyboard: Escape closes the tour at any time.
  useEffect(() => {
    if (tour.status !== "running") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeTour();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [tour.status, closeTour]);

  useEffect(() => {
    if (step) cardRef.current?.focus({ preventScroll: true });
  }, [step]);

  const welcomeRole = tour.status === "prompt" ? tour.role : null;
  const welcomeBody =
    welcomeRole === "operator" || !welcomeRole
      ? "Let's take a quick tour to help you understand your infrastructure dashboard."
      : `Let's take a quick tour of your ${TOUR_TITLE[welcomeRole]}.`;

  const welcome = (
    <Modal
      open={tour.status === "prompt" && !!welcomeRole}
      onClose={dismissPrompt}
      size="sm"
      title="Welcome to FROSTLINE"
      description={welcomeBody}
      footer={
        <>
          <Button onClick={dismissPrompt}>Skip for Now</Button>
          <Button variant="primary" onClick={() => welcomeRole && startTour(welcomeRole)}>
            Start Tour
          </Button>
        </>
      }
    >
      <p className="text-sm text-muted">
        You can replay this tour at any time from the Help icon in the top bar.
      </p>
    </Modal>
  );

  if (!step || !role || !user) return welcome;

  const isMobile = viewport.w < 640;
  const index = tour.stepIndex;
  const total = steps.length;
  const isLast = index === total - 1;
  const pad = 6;

  let cardStyle: CSSProperties;
  if (!rect || isMobile) {
    cardStyle = { left: 12, right: 12, bottom: 12, width: "auto" };
  } else {
    const below = rect.bottom + 14;
    const fitsBelow = below + CARD_HEIGHT_ESTIMATE < viewport.h;
    const top = fitsBelow ? below : Math.max(12, rect.top - 14 - CARD_HEIGHT_ESTIMATE);
    const left = Math.min(Math.max(12, rect.left), viewport.w - CARD_WIDTH - 12);
    cardStyle = { top, left, width: CARD_WIDTH };
  }

  return (
    <>
      {rect && onRoute && !isMobile ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[90] rounded-lg outline outline-2 outline-offset-0 outline-terracotta"
          style={{
            top: rect.top - pad,
            left: rect.left - pad,
            width: rect.width + pad * 2,
            height: rect.height + pad * 2,
            boxShadow: "0 0 0 9999px rgba(54, 54, 50, 0.55)",
          }}
        />
      ) : (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90] bg-ink/50" />
      )}
      {rect && onRoute && isMobile && (
        <div aria-hidden="true" className="pointer-events-none fixed z-[90] rounded-lg outline outline-2 outline-terracotta" style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} />
      )}
      <div
        ref={cardRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="false"
        aria-labelledby="tour-title"
        aria-describedby="tour-body"
        className="fixed z-[95] flex max-h-[70vh] flex-col overflow-y-auto rounded-lg border border-line bg-surface p-5 shadow-sm outline-none"
        style={cardStyle}
      >
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs font-medium uppercase tracking-[0.06em] text-muted">
            Step {index + 1} of {total}
          </p>
          <button
            type="button"
            aria-label="Close tour"
            title="Close tour"
            onClick={closeTour}
            className="grid h-7 w-7 place-items-center rounded text-muted hover:bg-canvas hover:text-ink"
          >
            ×
          </button>
        </div>
        <div className="mt-2 flex gap-1" aria-hidden="true">
          {steps.map((s, i) => (
            <span key={s.id} className={`h-1 flex-1 rounded-full ${i <= index ? "bg-navy" : "bg-line"}`} />
          ))}
        </div>
        <h2 id="tour-title" className="mt-4 text-base font-semibold text-ink">
          {step.title}
        </h2>
        <p id="tour-body" className="mt-1.5 text-sm leading-relaxed text-muted">
          {step.body}
        </p>
        {!onRoute && <p className="mt-2 text-xs text-muted">Opening the page for this step…</p>}
        <div className="mt-5 flex items-center justify-between gap-2">
          <button type="button" onClick={closeTour} className="text-sm text-muted underline-offset-2 hover:text-ink hover:underline">
            Skip tour
          </button>
          <div className="flex gap-2">
            <Button size="sm" onClick={prevStep} disabled={index === 0}>
              Back
            </Button>
            <Button size="sm" variant="primary" onClick={nextStep}>
              {isLast ? "Finish" : "Next"}
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
