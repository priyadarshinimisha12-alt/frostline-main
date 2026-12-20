"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import type { Role } from "@/types";
import { TOUR_STEPS } from "@/constants/tours";
import { setOnboardingState } from "@/services/authService";

export type ToastTone = "success" | "error" | "info";
export interface Toast {
  id: number;
  message: string;
  tone: ToastTone;
}

export type TourStatus = "idle" | "prompt" | "running";
export interface TourState {
  status: TourStatus;
  role: Role | null;
  stepIndex: number;
}

interface UiContextValue {
  toasts: Toast[];
  toast: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: number) => void;
  tour: TourState;
  promptTour: (role: Role) => void;
  dismissPrompt: () => void;
  startTour: (role: Role) => void;
  nextStep: () => void;
  prevStep: () => void;
  closeTour: () => void;
  replayTour: (role: Role) => void;
}

const UiContext = createContext<UiContextValue | null>(null);
const IDLE: TourState = { status: "idle", role: null, stepIndex: 0 };

export function UiProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [tour, setTour] = useState<TourState>(IDLE);
  const nextToastId = useRef(1);

  const dismissToast = useCallback((id: number) => {
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, tone: ToastTone = "info") => {
      const id = nextToastId.current++;
      setToasts((list) => [...list.slice(-2), { id, message, tone }]);
      window.setTimeout(() => dismissToast(id), 4200);
    },
    [dismissToast],
  );

  const promptTour = useCallback((role: Role) => setTour({ status: "prompt", role, stepIndex: 0 }), []);

  /** "Skip for Now" on the welcome prompt is remembered as skipped. */
  const dismissPrompt = useCallback(() => {
    setTour((t) => {
      if (t.role) setOnboardingState(t.role, "skipped");
      return IDLE;
    });
  }, []);

  const startTour = useCallback((role: Role) => setTour({ status: "running", role, stepIndex: 0 }), []);

  const replayTour = useCallback((role: Role) => setTour({ status: "running", role, stepIndex: 0 }), []);

  const nextStep = useCallback(() => {
    setTour((t) => {
      if (!t.role) return IDLE;
      const total = TOUR_STEPS[t.role].length;
      if (t.stepIndex >= total - 1) {
        setOnboardingState(t.role, "completed");
        return IDLE;
      }
      return { ...t, stepIndex: t.stepIndex + 1 };
    });
  }, []);

  const prevStep = useCallback(() => {
    setTour((t) => (t.stepIndex > 0 ? { ...t, stepIndex: t.stepIndex - 1 } : t));
  }, []);

  /** Closing or skipping the running tour is remembered as skipped. */
  const closeTour = useCallback(() => {
    setTour((t) => {
      if (t.role) setOnboardingState(t.role, "skipped");
      return IDLE;
    });
  }, []);

  const value = useMemo(
    () => ({
      toasts,
      toast,
      dismissToast,
      tour,
      promptTour,
      dismissPrompt,
      startTour,
      nextStep,
      prevStep,
      closeTour,
      replayTour,
    }),
    [toasts, toast, dismissToast, tour, promptTour, dismissPrompt, startTour, nextStep, prevStep, closeTour, replayTour],
  );

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi(): UiContextValue {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error("useUi must be used inside UiProvider");
  return ctx;
}
