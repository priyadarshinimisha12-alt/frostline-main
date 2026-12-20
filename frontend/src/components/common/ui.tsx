"use client";

import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from "react";
import { X, ChevronDown, CircleAlert } from "lucide-react";

export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

/* ------------------------------------------------------------------ Buttons */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md";

const BUTTON_BASE =
  "inline-flex items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone focus-visible:ring-offset-1 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-50";
const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary: "border border-ink bg-ink text-canvas hover:border-ink-hover hover:bg-ink-hover",
  secondary: "border border-line bg-surface text-ink hover:border-stone hover:bg-sand",
  ghost: "text-muted hover:bg-sand hover:text-ink",
  danger: "border border-critical bg-critical text-white hover:border-critical-ink hover:bg-critical-ink",
};
const BUTTON_SIZE: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-sm",
};

export function Button({
  variant = "secondary",
  size = "md",
  icon,
  className,
  children,
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize; icon?: ReactNode }) {
  return (
    <button type={type} className={cx(BUTTON_BASE, BUTTON_VARIANT[variant], BUTTON_SIZE[size], className)} {...rest}>
      {icon}
      {children}
    </button>
  );
}

export function IconButton({
  label,
  icon,
  className,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string; icon: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex h-9 w-9 items-center justify-center rounded-md text-muted transition-colors hover:bg-sand hover:text-ink disabled:opacity-40",
        className,
      )}
      {...rest}
    >
      {icon}
    </button>
  );
}

/* ----------------------------------------------------------------- Badges */

export type Tone = "neutral" | "navy" | "critical" | "warning" | "stable" | "ice";

const TONE: Record<Tone, string> = {
  neutral: "border-line bg-surface text-muted",
  navy: "border-ink/25 bg-ink/[0.07] text-ink",
  critical: "border-critical/35 bg-critical/[0.09] text-critical-ink",
  warning: "border-terracotta/45 bg-terracotta/[0.12] text-terracotta-ink",
  stable: "border-stone bg-sand text-ink",
  ice: "border-line bg-sand/70 text-ink",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded border px-2 py-0.5 text-[11px] font-medium tracking-[0.01em]",
        TONE[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------ Surfaces */

export function Card({
  children,
  className,
  as: Tag = "div",
  ...rest
}: { children: ReactNode; className?: string; as?: "div" | "section" | "article" } & HTMLAttributes<HTMLElement> & { "data-tour"?: string }) {
  return (
    <Tag className={cx("rounded-lg border border-line bg-surface", className)} {...rest}>
      {children}
    </Tag>
  );
}

export function SectionHeading({
  title,
  description,
  actions,
  id,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  id?: string;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 id={id} className="text-base font-semibold text-ink">
          {title}
        </h2>
        {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 border-b border-line pb-5 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.09em] text-muted">
            <span className="h-px w-4 bg-copper" aria-hidden="true" />
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1.5 text-2xl font-semibold tracking-[-0.02em] text-ink md:text-[28px]">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function StatTile({
  label,
  value,
  hint,
  icon,
  tone = "neutral",
  borderless = false,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: ReactNode;
  tone?: Tone;
  borderless?: boolean;
}) {
  const iconTone: Record<Tone, string> = {
    neutral: "text-muted bg-sand",
    navy: "text-ink bg-sand",
    critical: "text-critical-ink bg-critical/[0.1]",
    warning: "text-terracotta-ink bg-terracotta/[0.14]",
    stable: "text-ink bg-sand",
    ice: "text-ink bg-sand",
  };
  const accentBar: Record<Tone, string> = {
    neutral: "bg-line",
    navy: "bg-ink",
    critical: "bg-critical",
    warning: "bg-terracotta",
    stable: "bg-warm-grey",
    ice: "bg-stone",
  };
  const inner = (
    <>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-muted">{label}</p>
        <span className={cx("grid h-7 w-7 shrink-0 place-items-center rounded", iconTone[tone])} aria-hidden="true">
          {icon}
        </span>
      </div>
      <p className="mt-2 text-[28px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-ink">{value}</p>
      {hint && <p className="mt-2 text-xs text-muted">{hint}</p>}
    </>
  );
  if (borderless) {
    return (
      <div className="relative bg-surface p-5">
        <span className={cx("absolute inset-x-0 top-0 h-[2px]", accentBar[tone])} aria-hidden="true" />
        {inner}
      </div>
    );
  }
  return (
    <Card className="relative overflow-hidden p-5">
      <span className={cx("absolute inset-x-0 top-0 h-[2px]", accentBar[tone])} aria-hidden="true" />
      {inner}
    </Card>
  );
}

export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: "info" | "warning" | "critical";
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const style = {
    info: "border-line border-l-ink bg-sand/70",
    warning: "border-terracotta/35 border-l-terracotta bg-terracotta/[0.09]",
    critical: "border-critical/35 border-l-critical bg-critical/[0.07]",
  }[tone];
  const iconTone = {
    info: "text-ink",
    warning: "text-terracotta-ink",
    critical: "text-critical-ink",
  }[tone];
  return (
    <div role={tone === "critical" ? "alert" : "note"} className={cx("flex gap-3 rounded-md border border-l-[3px] px-4 py-3 text-sm", style, className)}>
      <CircleAlert className={cx("mt-0.5 h-4 w-4 shrink-0", iconTone)} aria-hidden="true" />
      <div className="min-w-0">
        {title && <p className="font-medium text-ink">{title}</p>}
        <div className="mt-0.5 text-[13px] leading-relaxed text-muted">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex flex-col items-center justify-center gap-2 px-6 py-10 text-center", className)}>
      <span className="grid h-10 w-10 place-items-center rounded-full bg-canvas text-muted" aria-hidden="true">
        {icon ?? <CircleAlert className="h-4 w-4" />}
      </span>
      <p className="mt-1 font-medium text-ink">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function ErrorState({ title, message, onRetry }: { title: string; message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-start gap-2 rounded-lg border border-critical/30 bg-critical/[0.05] p-5">
      <p className="font-medium text-critical">{title}</p>
      <p className="text-sm text-muted">{message}</p>
      {onRetry && (
        <Button size="sm" onClick={onRetry} className="mt-1">
          Try again
        </Button>
      )}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cx("animate-pulse rounded bg-line/70", className)} />;
}

export function SkeletonRows({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3 p-5" role="status" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className="h-10 w-full" />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------- Forms */

export const inputClass =
  "h-10 w-full rounded-md border border-line bg-white px-3 text-sm text-ink placeholder:text-muted/65 transition-colors hover:border-stone focus:border-ink focus:outline-none focus:ring-2 focus:ring-stone/70 disabled:bg-sand/60 disabled:text-muted";

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
  className,
}: {
  label: string;
  htmlFor: string;
  error?: string | null;
  hint?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-xs text-muted">{hint}</p>}
      {error && (
        <p id={`${htmlFor}-error`} className="text-xs text-critical">
          {error}
        </p>
      )}
    </div>
  );
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-md border border-line bg-surface p-0.5">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={cx(
              "h-8 rounded px-3 text-sm font-medium transition-colors",
              active ? "bg-navy text-white" : "text-muted hover:text-ink",
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------- Overlays */

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onClose]);
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  useEscape(open, onClose);

  useEffect(() => {
    if (open) panelRef.current?.querySelector<HTMLElement>("input,select,textarea,button")?.focus();
  }, [open]);

  if (!open) return null;
  const width = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl" }[size];
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-ink/40" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cx(
          "relative flex max-h-[92vh] w-full flex-col rounded-t-xl border border-line bg-surface sm:rounded-lg",
          width,
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 id={titleId} className="text-base font-semibold text-ink">
              {title}
            </h2>
            {description && <p className="mt-1 text-sm text-muted">{description}</p>}
          </div>
          <IconButton label="Close dialog" onClick={onClose} icon={<X className="h-4 w-4" />} />
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const titleId = useId();
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div className="absolute inset-0 bg-ink/30" onClick={onClose} aria-hidden="true" />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex h-full w-full max-w-md flex-col border-l border-line bg-surface shadow-sm"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
          <h2 id={titleId} className="text-base font-semibold text-ink">
            {title}
          </h2>
          <IconButton label="Close panel" onClick={onClose} icon={<X className="h-4 w-4" />} />
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </aside>
    </div>
  );
}

export function Dropdown({
  label,
  trigger,
  children,
  align = "right",
}: {
  label: string;
  trigger: ReactNode;
  children: (close: () => void) => ReactNode;
  align?: "left" | "right";
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title={label}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-9 items-center gap-1 rounded-md px-1.5 text-muted transition-colors hover:bg-sand hover:text-ink"
      >
        {trigger}
        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="menu"
          className={cx(
            "absolute top-full z-50 mt-2 w-72 rounded-lg border border-line bg-surface py-1",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {children(close)}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ Logo */

export function Logo({ compact = false, tone = "dark" }: { compact?: boolean; tone?: "dark" | "light" }) {
  const isLight = tone === "light";
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" className="shrink-0">
        <rect
          width="28"
          height="28"
          rx="6"
          fill={isLight ? "rgba(255,255,255,0.08)" : "#363632"}
          stroke={isLight ? "rgba(208,198,184,0.4)" : "none"}
          strokeWidth={isLight ? "1" : "0"}
        />
        <path
          d="M7 10.5 L14 6.5 L21 10.5"
          fill="none"
          stroke="#89847B"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.75"
        />
        <path d="M7.5 10.5 L14 14.5 L20.5 10.5" fill="none" stroke="#D0C6B8" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14 14.5 L14 21.5" stroke="#A77B59" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="7.5" cy="10.5" r="1.75" fill="#F5F1E9" />
        <circle cx="20.5" cy="10.5" r="1.75" fill="#F5F1E9" />
        <circle cx="14" cy="14.5" r="1.9" fill="#FFFFFF" stroke="#363632" strokeWidth="0.6" />
        <circle cx="14" cy="21.5" r="1.75" fill="#A77B59" stroke="#F5F1E9" strokeWidth="0.8" />
      </svg>
      {!compact && (
        <span className={cx("text-[15px] font-semibold tracking-[0.14em]", isLight ? "text-canvas" : "text-ink")}>
          FROSTLINE
        </span>
      )}
    </span>
  );
}
