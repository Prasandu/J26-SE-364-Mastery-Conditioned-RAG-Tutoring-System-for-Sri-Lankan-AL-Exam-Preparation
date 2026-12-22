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
 * - Progress: My results (component 2) and the study planner's pages (component 3)
 * - AI tutor: the tutor's pages (component 4)
 * This is the only menu on the site: the planner and the tutor list their pages
 * here, not in a second row of tabs under it.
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
          { to: "/planning/dashboard", label: "Dashboard" },
          { to: "/planning/plan", label: "Study plan" },
          { to: "/planning/setup", label: "Plan set-up" },
        ],
      },
      {
        label: "AI tutor",
        items: [
          { to: "/tutor/chat", label: "Chat" },
          { to: "/tutor/practice", label: "Review mistakes" },
          { to: "/tutor/worked-example", label: "Worked steps" },
          { to: "/tutor/consultation", label: "Consultation" },
          { to: "/tutor/report", label: "Report" },
        ],
      },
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
