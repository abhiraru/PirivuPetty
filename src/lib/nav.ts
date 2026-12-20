import type { Role } from "@prisma/client";
import type { TabItem } from "@/components/BottomTabs";
import type { NavGroup } from "@/components/SidebarShell";
import { db } from "@/lib/db";

export const ADMIN_GROUPS: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { href: "/admin", label: "Overview", icon: "home", exact: true },
      { href: "/admin/fund", label: "Fund summary", icon: "wallet" },
    ],
  },
  {
    title: "Festival & Data",
    items: [
      { href: "/admin/festivals", label: "Festivals", icon: "calendar" },
      { href: "/admin/areas", label: "Areas & collectors", icon: "map" },
      { href: "/admin/households", label: "Households", icon: "users" },
      { href: "/admin/households/import", label: "Import Excel", icon: "upload" },
    ],
  },
  {
    title: "Governance",
    items: [
      { href: "/admin/reports", label: "Reports", icon: "chart" },
      { href: "/admin/audit", label: "Audit log", icon: "shield" },
      { href: "/admin/backup", label: "Backup", icon: "download" },
      { href: "/admin/users", label: "Users", icon: "user" },
    ],
  },
];

export const PRESIDENT_GROUPS: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { href: "/president", label: "Overview", icon: "home", exact: true },
      { href: "/president/fund", label: "Fund summary", icon: "wallet" },
    ],
  },
  {
    title: "Collections & Spending",
    items: [
      { href: "/president/households", label: "Households", icon: "users" },
      { href: "/president/expenses", label: "Expenses & bills", icon: "receipt" },
      { href: "/president/treasury", label: "Treasury activity", icon: "bank" },
    ],
  },
  {
    title: "Reports & Audit",
    items: [
      { href: "/president/reports", label: "Reports", icon: "chart" },
      { href: "/president/audit", label: "Audit log", icon: "shield" },
    ],
  },
];

export const COLLECTOR_GROUPS: NavGroup[] = [
  {
    title: "Field Work",
    items: [
      { href: "/collector", label: "Today", icon: "home", exact: true },
      { href: "/collector/households", label: "My households", icon: "users", exact: true },
      { href: "/collector/households/new", label: "Add household", icon: "plus" },
      { href: "/collector/payments", label: "My statement", icon: "chart" },
      { href: "/collector/handover", label: "Cash & handover", icon: "wallet" },
    ],
  },
];

export const COLLECTOR_TABS: TabItem[] = [
  { href: "/collector", label: "Today", icon: "home", exact: true },
  { href: "/collector/households", label: "Households", icon: "users" },
  { href: "/collector/handover", label: "Cash", icon: "wallet" },
  { href: "/collector/payments", label: "Statement", icon: "chart" },
  { href: "/account", label: "Me", icon: "user" },
];

export async function getTreasurerGroups(festivalId?: string | null): Promise<NavGroup[]> {
  const [pendingHandovers, openCheques] = festivalId
    ? await Promise.all([
        db.handover.count({ where: { festivalId, status: "PENDING" } }),
        db.collection.count({
          where: { festivalId, status: "VALID", mode: "CHEQUE", chequeStatus: { in: ["RECEIVED", "DEPOSITED"] } },
        }),
      ])
    : [0, 0];

  return [
    {
      title: "Daily Work",
      items: [
        { href: "/treasurer", label: "Command center", icon: "home", exact: true },
        { href: "/treasurer/handovers", label: "Handovers", icon: "wallet", badge: pendingHandovers || undefined },
        { href: "/treasurer/cheques", label: "Cheques", icon: "file", badge: openCheques || undefined },
      ],
    },
    {
      title: "Ledger & Banking",
      items: [
        { href: "/treasurer/households", label: "Households", icon: "users" },
        { href: "/treasurer/expenses", label: "Expenses", icon: "receipt" },
        { href: "/treasurer/income", label: "Other income", icon: "plus" },
        { href: "/treasurer/bank", label: "Bank", icon: "bank" },
      ],
    },
    {
      title: "Close & Audit",
      items: [
        { href: "/treasurer/year-end", label: "Year-end close", icon: "check" },
        { href: "/treasurer/reports", label: "Reports", icon: "chart" },
      ],
    },
  ];
}

export async function getRoleShellProps(role: Role, festivalId?: string | null) {
  if (role === "ADMIN") {
    return { title: "Admin", groups: ADMIN_GROUPS, bottomTabs: undefined };
  }
  if (role === "PRESIDENT") {
    return { title: "President", groups: PRESIDENT_GROUPS, bottomTabs: undefined };
  }
  if (role === "TREASURER") {
    return { title: "Treasurer", groups: await getTreasurerGroups(festivalId), bottomTabs: undefined };
  }
  return { title: "Collector", groups: COLLECTOR_GROUPS, bottomTabs: COLLECTOR_TABS };
}
