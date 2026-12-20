import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Droplets,
  FlaskConical,
  Network,
  Route,
  ThermometerSnowflake,
} from "lucide-react";
import { Logo } from "@/components/common/ui";
import HeroDigitalTwin from "@/components/landing/HeroDigitalTwin";

const capabilities = [
  {
    index: "01",
    icon: Network,
    title: "Network Digital Twin",
    text: "Unify spring intakes, storage reservoirs, junctions, isolation valves, and household service lines in a single topology linked to live or demonstration reports.",
    meta: "Topology & asset registry",
    span: "md:col-span-2",
  },
  {
    index: "02",
    icon: ThermometerSnowflake,
    title: "Winter Risk Intelligence",
    text: "Score relative pipe exposure transparently using material, insulation, burial depth, installation type, and elevation—strictly distinct from measured temperatures.",
    meta: "Exposure indexing",
    span: "md:col-span-2",
  },
  {
    index: "03",
    icon: FlaskConical,
    title: "Scenario Simulation",
    text: "Run deterministic disruption scenarios on the fictional Himadri-01 network. Simulated reports stay clearly labelled and isolated from genuine village submissions.",
    meta: "Deterministic testing",
    span: "md:col-span-2",
  },
  {
    index: "04",
    icon: Route,
    title: "Response Optimisation",
    text: "Turn top-ranked candidate segments into prioritised work orders, assign field technicians, track on-site inspection findings, and record completed repairs.",
    meta: "Field coordination",
    span: "md:col-span-3",
    accent: "copper" as const,
  },
  {
    index: "05",
    icon: BarChart3,
    title: "Resilience Analytics",
    text: "Inspect why each segment ranked where it did—downstream coverage, contrary normal-flow reports, and evidence strength—before isolating supply across the village.",
    meta: "Explainable rankings",
    span: "md:col-span-3",
    accent: "navy" as const,
  },
];

const stages = [
  {
    n: "01",
    stage: "EXPLORE",
    heading: "Map topology and verify evidence",
    text: "Inspect households, valves, and pipeline branches alongside incoming resident reports. Verify valid observations so only clean evidence enters analysis.",
    dot: "bg-glacier border-navy",
    accent: "text-navy",
  },
  {
    n: "02",
    stage: "SIMULATE",
    heading: "Test failures and rank candidates",
    text: "Run fault localisation against live reports or deterministic winter scenarios to surface probable segments with transparent evidence strength.",
    dot: "bg-copper border-white",
    accent: "text-copper-ink",
  },
  {
    n: "03",
    stage: "OPTIMISE",
    heading: "Prioritise inspection and restore flow",
    text: "Dispatch technicians directly to high-evidence segments, record site findings, confirm repairs, and keep the community updated in plain language.",
    dot: "bg-navy border-white",
    accent: "text-navy",
  },
];

const specItems = [
  { label: "Demonstration village", value: "Himadri-01" },
  { label: "Households mapped", value: "40 service lines" },
  { label: "Distribution branches", value: "5 gravity branches" },
  { label: "Evidence discipline", value: "No frozen-pipe claims" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-line bg-canvas/95 backdrop-blur-[2px]">
        <nav aria-label="Primary" className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5 sm:px-6 lg:px-8">
          <Link href="/" aria-label="FROSTLINE home" className="shrink-0">
            <Logo />
          </Link>
          <div className="hidden items-center gap-8 text-[13.5px] font-medium text-muted md:flex">
            <a href="#product" className="transition-colors hover:text-navy">Product</a>
            <a href="#how-it-works" className="transition-colors hover:text-navy">How It Works</a>
            <a href="#features" className="transition-colors hover:text-navy">Features</a>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/sign-in"
              className="inline-flex h-9 items-center rounded-md px-3.5 text-sm font-medium text-ink transition-colors hover:bg-ice-mist"
            >
              Sign In
            </Link>
            <Link
              href="/sign-in"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-navy px-4 text-sm font-medium text-white transition-colors hover:bg-navy-deep"
            >
              Get Started
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </nav>
      </header>

      <main>
        {/* Hero */}
        <section id="product" className="border-b border-line bg-canvas">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-12 sm:px-6 lg:grid-cols-[minmax(0,0.84fr)_minmax(0,1.16fr)] lg:gap-12 lg:px-8 lg:py-16">
            <div className="max-w-xl">
              <p className="inline-flex items-center gap-2.5 font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-muted">
                <span className="h-px w-6 bg-copper" aria-hidden="true" />
                Winter Infrastructure Intelligence
              </p>

              <h1 className="mt-5 text-[clamp(2.35rem,4.6vw,3.55rem)] font-semibold leading-[1.06] tracking-[-0.028em] text-navy">
                Understand the failure. Restore the flow.
              </h1>

              <p className="mt-5 text-base leading-[1.65] text-muted md:text-[17px]">
                An intelligent infrastructure platform that helps communities and maintenance teams identify probable water distribution failures during extreme winter conditions.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/sign-in"
                  className="inline-flex h-11 items-center gap-2 rounded-md bg-navy px-5 text-sm font-medium text-white transition-colors hover:bg-navy-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ice/50 focus-visible:ring-offset-2"
                >
                  Explore FROSTLINE
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex h-11 items-center rounded-md border border-line bg-surface px-5 text-sm font-medium text-ink transition-colors hover:border-glacier hover:bg-ice-mist/60"
                >
                  How It Works
                </a>
              </div>

              <div className="mt-8 border-l-2 border-stone pl-4">
                <p className="text-[13px] leading-relaxed text-muted">
                  FROSTLINE never claims to physically detect frozen pipes. It ranks probable fault locations from verified household reports, winter exposure characteristics, and network topology—guiding field inspection where it matters most.
                </p>
              </div>
            </div>

            <div className="min-w-0">
              <HeroDigitalTwin />
            </div>
          </div>
        </section>

        {/* Restrained engineering spec band */}
        <section aria-label="Network reference specifications" className="border-b border-line bg-surface">
          <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-y divide-line md:grid-cols-4 md:divide-y-0">
            {specItems.map((item) => (
              <div key={item.label} className="px-5 py-4 sm:px-6 lg:px-8">
                <p className="font-mono text-[10px] uppercase tracking-[0.09em] text-muted">{item.label}</p>
                <p className="mt-1 text-sm font-semibold text-navy">{item.value}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Five Core Capabilities */}
        <section id="features" className="mx-auto max-w-7xl px-5 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.11em] text-muted">
                <span className="h-px w-5 bg-navy" aria-hidden="true" />
                Platform capabilities
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-navy md:text-[32px]">
                Built for remote winter water systems
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-muted md:text-[15px]">
                Five tightly integrated modules turn scattered household observations into structured field decisions.
              </p>
            </div>
            <Link
              href="/sign-in"
              className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-navy hover:text-copper-ink"
            >
              Open demonstration workspace
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-6">
            {capabilities.map((cap) => {
              const Icon = cap.icon;
              return (
                <article
                  key={cap.title}
                  className={`group relative flex flex-col justify-between bg-surface p-6 transition-colors hover:bg-ice-mist/35 lg:p-7 ${cap.span}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className={`grid h-9 w-9 place-items-center rounded-md border ${
                          cap.accent === "copper"
                            ? "border-copper/40 bg-copper/[0.1] text-copper-ink"
                            : "border-line bg-ice-mist text-navy"
                        }`}
                        aria-hidden="true"
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.75} />
                      </span>
                      <span className="font-mono text-[11px] text-muted/80">{cap.index}</span>
                    </div>
                    <h3 className="mt-5 text-[16px] font-semibold tracking-[-0.01em] text-navy">{cap.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted">{cap.text}</p>
                  </div>
                  <p className="mt-5 flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.07em] text-muted">
                    <span
                      className={`h-1 w-1 rounded-full ${cap.accent === "copper" ? "bg-copper" : "bg-glacier"}`}
                      aria-hidden="true"
                    />
                    {cap.meta}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* How FROSTLINE Works: EXPLORE -> SIMULATE -> OPTIMISE */}
        <section id="how-it-works" className="border-t border-line bg-ice-mist/55">
          <div className="mx-auto max-w-7xl px-5 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.11em] text-muted">
                <span className="h-px w-5 bg-copper" aria-hidden="true" />
                Operational workflow
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-navy md:text-[32px]">
                How FROSTLINE works
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-muted md:text-[15px]">
                A disciplined three-stage cycle from household observation to verified repair.
              </p>
            </div>

            {/* Connecting desktop workflow track */}
            <div className="relative mt-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-6 right-6 top-5 hidden items-center md:flex"
              >
                <svg className="h-4 w-full" viewBox="0 0 900 16" preserveAspectRatio="none">
                  <line x1="0" y1="8" x2="900" y2="8" stroke="#D0C6B8" strokeWidth="1.5" strokeDasharray="5 5" />
                  <path d="M292 4 L300 8 L292 12" fill="none" stroke="#89847B" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M592 4 L600 8 L592 12" fill="none" stroke="#A77B59" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>

              <ol className="relative grid gap-6 md:grid-cols-3 md:gap-8">
                {stages.map((s) => (
                  <li key={s.n} className="relative flex flex-col">
                    <div className="flex items-center gap-3">
                      <span
                        className={`z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 font-mono text-xs font-semibold ${
                          s.stage === "SIMULATE"
                            ? "border-terracotta bg-terracotta text-white"
                            : s.stage === "OPTIMISE"
                            ? "border-ink bg-ink text-canvas"
                            : "border-ink bg-white text-ink"
                        }`}
                      >
                        {s.n}
                      </span>
                      <span className={`font-mono text-xs font-semibold tracking-[0.14em] ${s.accent}`}>
                        {s.stage}
                      </span>
                    </div>
                    <div className="mt-4 flex-1 rounded-lg border border-line bg-surface p-5">
                      <h3 className="text-[15.5px] font-semibold text-navy">{s.heading}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Role alignment strip */}
            <div className="mt-10 flex flex-col gap-3 rounded-lg border border-line bg-surface px-5 py-4 sm:flex-row sm:items-center sm:gap-4">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-ice-mist text-navy" aria-hidden="true">
                <Droplets className="h-4 w-4" />
              </span>
              <p className="text-[13.5px] leading-relaxed text-muted">
                <span className="font-semibold text-navy">Residents</span> report issues in plain language.{" "}
                <span className="font-semibold text-navy">Operators</span> verify reports, run fault diagnosis, and coordinate response.{" "}
                <span className="font-semibold text-navy">Field technicians</span> inspect assigned segments and close repairs.
              </p>
            </div>
          </div>
        </section>

        {/* Closing navy anchor CTA */}
        <section className="bg-ink bg-eng-grid-dark text-canvas">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 py-14 sm:px-6 md:flex-row md:items-center lg:px-8">
            <div className="max-w-xl">
              <p className="inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.12em] text-stone">
                <span className="h-px w-5 bg-terracotta" aria-hidden="true" />
                Himadri-01 · Live Interactive Demonstration
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-canvas md:text-[28px]">
                Explore the village network and run a fault diagnosis.
              </h2>
              <p className="mt-2 text-sm text-stone">
                Sign in with any demonstration profile—Resident, Operator, or Field Technician—with guided onboarding included.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/sign-in"
                className="inline-flex h-11 items-center gap-2 rounded-md bg-canvas px-5 text-sm font-medium text-ink transition-colors hover:bg-sand"
              >
                Explore FROSTLINE
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a
                href="#product"
                className="inline-flex h-11 items-center rounded-md border border-canvas/25 px-5 text-sm font-medium text-canvas transition-colors hover:bg-canvas/10"
              >
                Back to top
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-line bg-surface">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-10 sm:px-6 md:grid-cols-[1.5fr_1fr_1fr] lg:px-8">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
              FROSTLINE is a winter infrastructure intelligence system. Probable fault locations are evidence-based and require field inspection.
            </p>
            <p className="mt-2.5 font-mono text-[11px] text-muted">
              Demonstration build · Fictional village Himadri-01 · Synthetic dataset
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-col gap-2.5 text-sm text-muted">
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-navy">Platform</p>
            <a href="#product" className="w-fit hover:text-navy">Product</a>
            <a href="#how-it-works" className="w-fit hover:text-navy">How It Works</a>
            <a href="#features" className="w-fit hover:text-navy">Features</a>
          </nav>
          <nav aria-label="Access" className="flex flex-col gap-2.5 text-sm text-muted">
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-navy">Workspace</p>
            <Link href="/sign-in" className="w-fit hover:text-navy">Sign In</Link>
            <Link href="/sign-in" className="w-fit hover:text-navy">Demonstration access</Link>
          </nav>
        </div>
        <p className="border-t border-line px-6 py-4 text-center text-xs text-muted">
          © 2026 FROSTLINE · Winter Infrastructure Intelligence
        </p>
      </footer>
    </div>
  );
}
