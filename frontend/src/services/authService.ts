import type { AuthUser, Role } from "@/types";
import { ROLE_LABEL } from "@/constants/navigation";
import { RESIDENT_HOUSEHOLD_ID } from "@/data/himadri";
import { wait } from "./api";

/**
 * Demonstration authentication. Replace the body of signIn with a call to the
 * backend auth endpoint when it is available. The rest of the app depends only
 * on the AuthUser shape returned here.
 */
const SESSION_KEY = "frostline.session.v1";
const DEMO_PASSWORD = "frostline-demo";

interface DemoAccount extends AuthUser {
  password: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: "usr-resident-01",
    name: "Sunita Rawat",
    email: "resident@frostline.demo",
    role: "resident",
    title: `Resident · ${RESIDENT_HOUSEHOLD_ID}`,
    householdId: RESIDENT_HOUSEHOLD_ID,
    password: DEMO_PASSWORD,
  },
  {
    id: "usr-operator-01",
    name: "Village Operator",
    email: "operator@frostline.demo",
    role: "operator",
    title: "Water committee · Himadri-01",
    password: DEMO_PASSWORD,
  },
  {
    id: "usr-technician-01",
    name: "Ravi Negi",
    email: "technician@frostline.demo",
    role: "technician",
    title: "Field technician",
    password: DEMO_PASSWORD,
  },
];

export interface SignInInput {
  email: string;
  password: string;
  role: Role;
}

function publicUser(account: DemoAccount): AuthUser {
  const { password: _password, ...user } = account;
  return user;
}

function persist(user: AuthUser) {
  if (typeof window !== "undefined") window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

export async function signIn(input: SignInInput): Promise<AuthUser> {
  await wait(250);
  const email = input.email.trim().toLowerCase();
  const account = DEMO_ACCOUNTS.find((a) => a.email === email);
  if (!account || account.password !== input.password) {
    throw new Error("Email or password is incorrect.");
  }
  if (account.role !== input.role) {
    throw new Error(`This account uses ${ROLE_LABEL[account.role]} access. Choose that role to continue.`);
  }
  const user = publicUser(account);
  persist(user);
  return user;
}

export async function signInAsDemo(role: Role): Promise<AuthUser> {
  await wait(150);
  const account = DEMO_ACCOUNTS.find((a) => a.role === role);
  if (!account) throw new Error("Demo profile not found.");
  const user = publicUser(account);
  persist(user);
  return user;
}

export function getSession(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export async function signOut(): Promise<void> {
  await wait(60);
  if (typeof window !== "undefined") window.localStorage.removeItem(SESSION_KEY);
}

export type OnboardingState = "completed" | "skipped";

const onboardingKey = (role: Role) => `frostline.onboarding.v1.${role}`;

export function getOnboardingState(role: Role): OnboardingState | null {
  if (typeof window === "undefined") return null;
  const value = window.localStorage.getItem(onboardingKey(role));
  return value === "completed" || value === "skipped" ? value : null;
}

export function setOnboardingState(role: Role, state: OnboardingState | null): void {
  if (typeof window === "undefined") return;
  if (state === null) window.localStorage.removeItem(onboardingKey(role));
  else window.localStorage.setItem(onboardingKey(role), state);
}
