"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Boxes,
  CircleQuestionMark,
  FileText,
  FlaskConical,
  Home,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  ScanSearch,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useData } from "@/context/DataContext";
import { useUi } from "@/context/UiContext";
import { Badge, Button, Dropdown, IconButton, Logo, cx, type Tone } from "@/components/common/ui";
import { NAV_ITEMS, ROLE_HOME, ROLE_LABEL, ROUTE_ACCESS, type NavIconName } from "@/constants/navigation";
import { getOnboardingState } from "@/services/authService";
import { VILLAGE } from "@/data/himadri";
import { pluralize } from "@/utils/format";
import TourOverlay from "@/components/onboarding/TourOverlay";

const ICONS: Record<NavIconName, LucideIcon> = {
  LayoutDashboard,
  Network,
  FileText,
  ScanSearch,
  Wrench,
  Boxes,
  FlaskConical,
  LifeBuoy,
  Home,
};

interface Notice {
  id: string;
  text: string;
  href: string;
}

export default function AppShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, status, signOut } = useAuth();
  const { reports, villageReports, workOrders, incidents, scenario, dataset, backendStatus, backendHealth, checkBackend } = useData();
  const { toast, promptTour, tour } = useUi();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const promptedFor = useRef<string | null>(null);

  const allowed = !user || (ROUTE_ACCESS[pathname]?.includes(user.role) ?? true);

  useEffect(() => {
    if (status === "anonymous") router.replace("/sign-in");
  }, [status, router]);

  useEffect(() => {
    if (user && !allowed) {
      toast("That page is not available for your role.", "info");
      router.replace(ROLE_HOME[user.role]);
    }
  }, [user, allowed, router, toast]);

  useEffect(() => {
    if (!user || tour.status !== "idle" || promptedFor.current === user.id) return;
    promptedFor.current = user.id;
    if (getOnboardingState(user.role) === null) promptTour(user.role);
  }, [user, tour.status, promptTour]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const notices = useMemo<Notice[]>(() => {
    if (!user) return [];
    const items: Notice[] = [];
    if (user.role === "operator") {
      const pending = reports.filter((r) => r.status === "pending");
      if (pending.length) items.push({ id: "pending", text: `${pluralize(pending.length, "report")} waiting for verification`, href: "/reports" });
      incidents
        .filter((i) => i.status === "open")
        .forEach((i) => items.push({ id: i.id, text: `${i.id}: ${i.title} is open`, href: "/diagnosis" }));
      workOrders
        .filter((w) => w.status === "inspected")
        .forEach((w) => items.push({ id: w.id, text: `${w.id} has inspection findings to review`, href: "/work-orders" }));
    } else if (user.role === "technician") {
      workOrders
        .filter((w) => w.assignee === user.name && w.status !== "resolved")
        .forEach((w) => items.push({ id: w.id, text: `${w.id} is assigned to you`, href: "/work-orders" }));
    } else {
      villageReports
        .filter((r) => r.householdId === user.householdId && r.status === "pending")
        .forEach((r) => items.push({ id: r.id, text: `Report ${r.id} is waiting for review`, href: "/resident" }));
    }
    return items;
  }, [user, reports, villageReports, incidents, workOrders]);

  if (status !== "authenticated" || !user || !allowed) {
    return (
      <div className="grid min-h-screen place-items-center px-6">
        <p role="status" className="text-sm text-muted">
          Loading your workspace…
        </p>
      </div>
    );
  }

  const navItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role));

  const handleSignOut = async () => {
    await signOut();
    toast("You have signed out.", "success");
    router.replace("/sign-in");
  };

  const sidebar = (compact: boolean, onNavigate?: () => void) => (
    <nav aria-label="Primary" className="flex flex-1 flex-col gap-1 px-2.5 py-4">
      {!compact && (
        <p className="mb-1.5 px-2.5 font-mono text-[10px] font-medium uppercase tracking-[0.11em] text-warm-grey">
          {ROLE_LABEL[user.role]}
        </p>
      )}
      {navItems.map((item) => {
        const Icon = ICONS[item.icon];
        const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            id={item.tourId}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            title={compact ? item.label : undefined}
            className={cx(
              "group relative flex h-9 items-center gap-3 rounded-md px-3 text-[13.5px] font-medium transition-colors duration-150",
              compact && "justify-center px-0",
              active
                ? "bg-surface text-ink ring-1 ring-line"
                : "text-muted hover:bg-line/60 hover:text-ink",
            )}
          >
            {active && (
              <span
                className="absolute bottom-1.5 left-0 top-1.5 w-[3px] rounded-r bg-terracotta"
                aria-hidden="true"
              />
            )}
            <Icon
              className={cx(
                "h-4 w-4 shrink-0 transition-colors",
                active ? "text-terracotta" : "text-warm-grey group-hover:text-ink",
              )}
              strokeWidth={1.75}
              aria-hidden="true"
            />
            {!compact && <span className="truncate">{item.label}</span>}
            {compact && <span className="sr-only">{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );

  const datasetBadge =
    dataset === "simulation" && scenario ? (
      <Badge tone="warning" className="hidden lg:inline-flex">
        SIMULATED · {scenario.title}
      </Badge>
    ) : (
      <Badge tone="neutral" className="hidden md:inline-flex">
        Demo workspace · synthetic data
      </Badge>
    );

  const backendBadge =
    user.role === "operator" || user.role === "technician" ? (
      <button
        type="button"
        onClick={() => void checkBackend()}
        title={
          backendStatus === "connected"
            ? `FastAPI backend connected${backendHealth?.api_version ? ` (v${backendHealth.api_version})` : ""}. Click to re-check.`
            : "FastAPI hydraulic backend unavailable; using demonstration data where supported. Click to retry."
        }
        className="hidden sm:inline-flex"
      >
        <Badge
          tone={
            backendStatus === "connected"
              ? "stable"
              : backendStatus === "checking"
                ? "neutral"
                : "warning"
          }
          className="cursor-pointer transition-opacity hover:opacity-80"
        >
          <span
            aria-hidden="true"
            className={cx(
              "h-1.5 w-1.5 rounded-full",
              backendStatus === "connected"
                ? "bg-ink"
                : backendStatus === "checking"
                  ? "bg-warm-grey"
                  : "bg-critical",
            )}
          />
          {backendStatus === "connected"
            ? "Backend connected"
            : backendStatus === "checking"
              ? "Checking backend…"
              : backendStatus === "demonstration"
                ? "Demonstration mode"
                : "Backend unavailable"}
        </Badge>
      </button>
    ) : null;

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 flex h-14 items-center gap-2 border-b border-line bg-surface px-3 md:gap-3 md:px-5">
        <IconButton label="Open navigation menu" className="lg:hidden" onClick={() => setMobileOpen(true)} icon={<Menu className="h-5 w-5" />} />
        <Link href={ROLE_HOME[user.role]} aria-label="FROSTLINE home" className="shrink-0">
          <Logo compact={false} />
        </Link>
        <span className="mx-1 hidden h-5 w-px bg-line md:block" aria-hidden="true" />
        {user.role === "resident" ? (
          <span className="hidden rounded border border-line bg-ice-mist/60 px-2 py-0.5 font-mono text-xs font-medium text-navy sm:inline">{VILLAGE.name}</span>
        ) : (
          <label className="hidden sm:flex items-center gap-2 text-sm text-muted">
            <span className="sr-only">Village</span>
            <select
              id="village-selector"
              aria-label="Village"
              defaultValue={VILLAGE.id}
              onChange={() => toast("Himadri-01 is the only village in this demonstration workspace.", "info")}
              className="h-8 rounded-md border border-line bg-ice-mist/55 px-2.5 text-[13px] font-medium text-navy transition-colors hover:border-glacier focus:border-navy focus:outline-none focus:ring-2 focus:ring-glacier/40"
            >
              <option value={VILLAGE.id}>{VILLAGE.name}</option>
            </select>
          </label>
        )}
        <div className="ml-1 flex items-center gap-2">
          {datasetBadge}
          {backendBadge}
        </div>
        <div className="ml-auto flex items-center gap-1 md:gap-2">
          <Dropdown
            label={`Notifications (${notices.length})`}
            trigger={
              <span className="relative inline-flex">
                <Bell className="h-4 w-4" aria-hidden="true" />
                {notices.length > 0 && (
                  <span className="absolute -right-1.5 -top-1.5 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-critical px-0.5 text-[9px] font-semibold leading-none text-white">
                    {notices.length}
                  </span>
                )}
              </span>
            }
          >
            {() => (
              <div className="max-h-80 overflow-y-auto">
                <p className="px-4 py-2 text-xs font-medium uppercase tracking-[0.06em] text-muted">Notifications</p>
                {notices.length === 0 && <p className="px-4 pb-3 text-sm text-muted">Nothing needs your attention.</p>}
                {notices.map((n) => (
                  <Link key={n.id} href={n.href} role="menuitem" className="block border-t border-line px-4 py-2.5 text-sm text-ink hover:bg-canvas">
                    {n.text}
                  </Link>
                ))}
              </div>
            )}
          </Dropdown>
          <IconButton label="Help and tutorials" onClick={() => router.push("/help")} icon={<CircleQuestionMark className="h-4 w-4" />} />
          <Dropdown
            label="Account menu"
            trigger={
              <span className="flex items-center gap-2">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-navy text-xs font-semibold text-white" aria-hidden="true">
                  {user.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                </span>
              </span>
            }
          >
            {(close) => (
              <div>
                <div className="px-4 py-3">
                  <p className="text-sm font-medium text-ink">{user.name}</p>
                  <p className="text-xs text-muted">{ROLE_LABEL[user.role]} · {user.title}</p>
                </div>
                <div className="border-t border-line py-1">
                  <Link href="/help" role="menuitem" onClick={close} className="block px-4 py-2 text-sm text-ink hover:bg-canvas">
                    Help & Tutorials
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      close();
                      void handleSignOut();
                    }}
                    className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-ink hover:bg-canvas"
                  >
                    <LogOut className="h-4 w-4 text-muted" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </Dropdown>
        </div>
      </header>

      <div className="flex">
        <aside
          aria-label="Sidebar"
          className={cx(
            "sticky top-14 hidden h-[calc(100vh-56px)] shrink-0 flex-col border-r border-line bg-sand transition-[width] duration-200 lg:flex",
            collapsed ? "w-16" : "w-60",
          )}
        >
          {sidebar(collapsed)}
          <div className="border-t border-line p-2">
            <IconButton
              label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              onClick={() => setCollapsed((c) => !c)}
              className="w-full text-warm-grey hover:bg-line/60 hover:text-ink"
              icon={collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            />
          </div>
        </aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-[60] lg:hidden">
            <div className="absolute inset-0 bg-ink/40" onClick={() => setMobileOpen(false)} aria-hidden="true" />
            <aside role="dialog" aria-modal="true" aria-label="Navigation" className="relative flex h-full w-72 max-w-[85vw] flex-col border-r border-line bg-sand text-ink shadow-sm">
              <div className="flex h-14 items-center justify-between border-b border-line px-4">
                <Logo />
                <IconButton
                  label="Close navigation menu"
                  onClick={() => setMobileOpen(false)}
                  className="text-warm-grey hover:bg-line/60 hover:text-ink"
                  icon={<X className="h-4 w-4" />}
                />
              </div>
              <div className="flex-1 overflow-y-auto">{sidebar(false, () => setMobileOpen(false))}</div>
              <div className="border-t border-line p-4 text-xs text-muted">
                Signed in as <span className="font-medium text-ink">{user.name}</span>
                <Button
                  size="sm"
                  variant="secondary"
                  className="mt-2 w-full"
                  onClick={() => void handleSignOut()}
                  icon={<LogOut className="h-3.5 w-3.5" />}
                >
                  Sign out
                </Button>
              </div>
            </aside>
          </div>
        )}

        <main id="main" className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
          <div className="mx-auto w-full max-w-[1320px]">{children}</div>
        </main>
      </div>

      <TourOverlay />
    </div>
  );
}

export type { Tone };
