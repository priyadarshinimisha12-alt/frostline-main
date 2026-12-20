import type { Role } from "@/types";

export const ROLE_HOME: Record<Role, string> = {
  resident: "/resident",
  operator: "/dashboard",
  technician: "/work-orders",
};

export const ROLE_LABEL: Record<Role, string> = {
  resident: "Resident",
  operator: "Operator",
  technician: "Field technician",
};

/** Frontend route guard. Backend authorisation remains the security boundary. */
export const ROUTE_ACCESS: Record<string, Role[]> = {
  "/dashboard": ["operator"],
  "/network": ["operator", "technician"],
  "/reports": ["operator"],
  "/diagnosis": ["operator"],
  "/work-orders": ["operator", "technician"],
  "/assets": ["operator", "technician"],
  "/simulation": ["operator"],
  "/resident": ["resident"],
  "/help": ["resident", "operator", "technician"],
};

export type NavIconName =
  | "LayoutDashboard"
  | "Network"
  | "FileText"
  | "ScanSearch"
  | "Wrench"
  | "Boxes"
  | "FlaskConical"
  | "LifeBuoy"
  | "Home";

export interface NavItem {
  href: string;
  label: string;
  icon: NavIconName;
  roles: Role[];
  tourId?: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Overview", icon: "LayoutDashboard", roles: ["operator"], tourId: "nav-overview" },
  { href: "/network", label: "Village Network", icon: "Network", roles: ["operator", "technician"], tourId: "nav-network" },
  { href: "/reports", label: "Reports", icon: "FileText", roles: ["operator"], tourId: "nav-reports" },
  { href: "/diagnosis", label: "Fault Diagnosis", icon: "ScanSearch", roles: ["operator"], tourId: "nav-diagnosis" },
  { href: "/work-orders", label: "Work Orders", icon: "Wrench", roles: ["operator", "technician"], tourId: "nav-work-orders" },
  { href: "/assets", label: "Infrastructure Assets", icon: "Boxes", roles: ["operator", "technician"], tourId: "nav-assets" },
  { href: "/simulation", label: "Simulation", icon: "FlaskConical", roles: ["operator"], tourId: "nav-simulation" },
  { href: "/help", label: "Help & Tutorials", icon: "LifeBuoy", roles: ["resident", "operator", "technician"], tourId: "nav-help" },
  { href: "/resident", label: "My Household", icon: "Home", roles: ["resident"], tourId: "nav-resident" },
];
