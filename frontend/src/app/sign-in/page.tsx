"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Wrench, ScanSearch, House } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useUi } from "@/context/UiContext";
import { Button, Field, Logo, Notice, cx, inputClass } from "@/components/common/ui";
import { ROLE_HOME, ROLE_LABEL } from "@/constants/navigation";
import { DEMO_ACCOUNTS } from "@/services/authService";
import { errorMessage } from "@/services/api";
import { isValidEmail, cleanErrors, requireText, type FieldErrors } from "@/utils/validation";
import type { Role } from "@/types";

const PROFILES: { role: Role; title: string; text: string; icon: typeof House }[] = [
  { role: "resident", title: "Resident", text: "Report a water problem and follow its status.", icon: House },
  { role: "operator", title: "Operator", text: "Monitor the network, verify reports and run diagnosis.", icon: ScanSearch },
  { role: "technician", title: "Field technician", text: "Receive assigned work, inspect and record repairs.", icon: Wrench },
];

export default function SignInPage() {
  const router = useRouter();
  const { user, status, signIn, signInAsDemo } = useAuth();
  const { toast } = useUi();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("operator");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (status === "authenticated" && user) router.replace(ROLE_HOME[user.role]);
  }, [status, user, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const next = cleanErrors({
      email: !email.trim() ? "Enter your email address." : isValidEmail(email) ? null : "Enter a valid email address, such as name@example.org.",
      password: requireText(password, "Password", 6, 128),
    });
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const signedIn = await signIn({ email, password, role });
      toast(`Signed in as ${signedIn.name}.`, "success");
      router.replace(ROLE_HOME[signedIn.role]);
    } catch (err) {
      setFormError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const demo = async (target: Role) => {
    setBusy(true);
    try {
      const signedIn = await signInAsDemo(target);
      toast(`Demonstration access: ${ROLE_LABEL[signedIn.role]}.`, "info");
      router.replace(ROLE_HOME[signedIn.role]);
    } catch (err) {
      toast(errorMessage(err), "error");
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="relative flex flex-col justify-between overflow-hidden border-b border-line bg-sand bg-eng-grid px-8 py-10 text-ink md:px-14 lg:border-b-0 lg:border-r">
        {/* Restrained ridge line motif tying sign-in back to the landing digital twin */}
        <svg
          viewBox="0 0 600 180"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 w-full opacity-80"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polygon points="0,180 0,120 90,62 195,126 305,40 420,118 525,74 600,115 600,180" fill="#D0C6B8" fillOpacity="0.35" />
          <polyline points="0,120 90,62 195,126 305,40 420,118 525,74 600,115" fill="none" stroke="#BFB3A2" strokeWidth="1.2" />
          <line x1="90" y1="62" x2="195" y2="126" stroke="#A77B59" strokeWidth="1.8" strokeDasharray="5 5" opacity="0.9" />
        </svg>

        <Link href="/" aria-label="FROSTLINE home" className="relative z-10 w-fit">
          <Logo />
        </Link>
        <div className="relative z-10 mt-16 max-w-md lg:mt-0">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.11em] text-muted">
            <span className="h-px w-5 bg-terracotta" aria-hidden="true" />
            Himadri-01 · Demonstration
          </p>
          <h1 className="mt-4 text-3xl font-semibold leading-[1.14] tracking-[-0.02em] text-ink md:text-[34px]">
            When winter freezes the network, we find where it breaks.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Sign in to report water problems, monitor the village network or carry out field work. FROSTLINE ranks probable failure locations for inspection; it does not detect frozen pipes.
          </p>
        </div>
        <p className="relative z-10 mt-12 font-mono text-[11px] text-warm-grey">Synthetic demonstration data for a fictional village.</p>
      </aside>

      <main className="flex items-center justify-center px-5 py-12 md:px-10">
        <div className="w-full max-w-md space-y-8">
          <div>
            <h2 className="text-2xl font-semibold text-ink">Sign in</h2>
            <p className="mt-1 text-sm text-muted">Use your FROSTLINE account. Access depends on your role.</p>
          </div>

          {formError && (
            <div role="alert" className="rounded-md border border-critical/30 bg-critical/[0.06] px-4 py-3 text-sm text-critical">
              {formError}
            </div>
          )}

          <form noValidate onSubmit={submit} className="space-y-4" aria-label="Sign in form">
            <Field label="Email" htmlFor="si-email" error={errors.email}>
              <input id="si-email" type="email" autoComplete="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={!!errors.email} aria-describedby={errors.email ? "si-email-error" : undefined} />
            </Field>
            <Field label="Password" htmlFor="si-password" error={errors.password}>
              <input id="si-password" type="password" autoComplete="current-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!errors.password} aria-describedby={errors.password ? "si-password-error" : undefined} />
            </Field>
            <Field label="Sign in as" htmlFor="si-role" hint="Your role must match your account.">
              <select id="si-role" className={inputClass} value={role} onChange={(e) => setRole(e.target.value as Role)}>
                <option value="resident">Resident</option>
                <option value="operator">Operator</option>
                <option value="technician">Field technician</option>
              </select>
            </Field>
            <Button type="submit" variant="primary" disabled={busy} className="w-full">
              {busy ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <section aria-labelledby="demo-heading" className="space-y-3 border-t border-line pt-6">
            <div>
              <h3 id="demo-heading" className="text-sm font-semibold text-ink">Demonstration access</h3>
              <p className="text-xs text-muted">
                Open a demo profile without typing credentials. Demo password for all profiles: <span className="font-mono text-ink">frostline-demo</span>.
              </p>
            </div>
            <div className="grid gap-2">
              {PROFILES.map((p) => {
                const account = DEMO_ACCOUNTS.find((a) => a.role === p.role);
                const Icon = p.icon;
                return (
                  <button
                    key={p.role}
                    type="button"
                    onClick={() => void demo(p.role)}
                    disabled={busy}
                    className={cx(
                      "group flex items-center gap-3 rounded-lg border border-line bg-surface p-3.5 text-left transition-colors hover:border-ice hover:bg-canvas disabled:opacity-60",
                    )}
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-navy/[0.07] text-navy" aria-hidden="true">
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-ink">Continue as {p.title}</span>
                      <span className="block truncate text-xs text-muted">{p.text}</span>
                      <span className="block truncate font-mono text-[11px] text-muted">{account?.email}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
            <Notice tone="info">Demonstration accounts are for hackathon review only. Ordinary resident accounts cannot reach operator tools.</Notice>
          </section>
        </div>
      </main>
    </div>
  );
}
