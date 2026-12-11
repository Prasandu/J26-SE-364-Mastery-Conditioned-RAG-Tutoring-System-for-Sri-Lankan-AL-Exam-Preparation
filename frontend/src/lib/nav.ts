// What the top navigation shows to each kind of visitor. No React in here.

import type { AuthUser } from "@/api/types";

import { hasRole } from "./role";

export interface NavItem {
  to: string;
  label: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export type NavEntry = NavItem | NavGroup;

export function isGroup(entry: NavEntry): entry is NavGroup {
  return "items" in entry;
}

/** True on the page itself and on any page below it, e.g. /planning/plan under /planning. */
export function isUnder(pathname: string, to: string): boolean {
  return pathname === to || pathname.startsWith(`${to}/`);
}

/**
 * The navigation across all four components, grouped so it stays short:
 * - Learn: Virtual Lab (component 1), Papers and Practice (component 2)
 * - Progress: My results (component 2), Study plan (component 3)
 * - AI tutor (component 4)
 * A signed-out visitor sees what a student sees. Teachers and admins get their own
 * links instead of the student-only ones. The admin tools live inside the admin
 * shell (see AdminLayout), so there is only one link to it here.
 */
export function navEntries(user: AuthUser | null): NavEntry[] {
  const studentView = !user || user.role === "student";

  const learn: NavItem[] = [
    { to: "/lab", label: "Virtual Lab" },
    { to: "/papers", label: "Papers" },
  ];
  if (studentView) {
    learn.push({ to: "/practice", label: "Practice" });
  }

  const entries: NavEntry[] = [{ label: "Learn", items: learn }];
  if (studentView) {
    entries.push(
      {
        label: "Progress",
        items: [
          { to: "/my-results", label: "My results" },
          { to: "/planning", label: "Study plan" },
        ],
      },
      { to: "/tutor", label: "AI tutor" },
    );
  }
  if (!user || hasRole(user.role, "teacher")) {
    entries.push({ to: "/review", label: "Teacher review" });
  }
  if (user && hasRole(user.role, "admin")) {
    entries.push({ to: "/admin", label: "Admin dashboard" });
  }
  return entries;
}
