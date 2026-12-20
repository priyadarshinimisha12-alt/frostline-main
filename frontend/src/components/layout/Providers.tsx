"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/context/AuthContext";
import { DataProvider } from "@/context/DataContext";
import { UiProvider, useUi } from "@/context/UiContext";
import { cx } from "@/components/common/ui";

function ToastViewport() {
  const { toasts, dismissToast } = useUi();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={cx(
            "pointer-events-auto flex w-full max-w-sm items-start justify-between gap-3 rounded-md border bg-surface px-4 py-3 text-sm text-ink shadow-sm",
            t.tone === "success" && "border-l-4 border-l-ink",
            t.tone === "error" && "border-l-4 border-l-critical",
            t.tone === "info" && "border-l-4 border-l-stone",
          )}
        >
          <span>{t.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(t.id)}
            className="text-muted hover:text-ink"
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <DataProvider>
        <UiProvider>
          {children}
          <ToastViewport />
        </UiProvider>
      </DataProvider>
    </AuthProvider>
  );
}
