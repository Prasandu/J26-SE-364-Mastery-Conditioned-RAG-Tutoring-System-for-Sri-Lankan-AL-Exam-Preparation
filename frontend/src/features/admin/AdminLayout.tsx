import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";

import { Backdrop } from "@/components/Backdrop";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/hooks/useAuth";

const SECTIONS = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/papers", label: "Papers & schemes", end: false },
  { to: "/admin/import", label: "Import a PDF", end: false },
  { to: "/admin/past-papers", label: "Past paper (PDF)", end: false },
  { to: "/admin/resources", label: "Resource books", end: false },
  { to: "/admin/suggestions", label: "Topic suggestions", end: false },
  { to: "/admin/topics", label: "Syllabus graph", end: false },
  { to: "/admin/generate", label: "Generate a paper", end: false },
  { to: "/admin/users", label: "Users Management", end: false },
  { to: "/admin/classes", label: "Classes", end: false },
];

/**
 * The admin area's own shell - a sidebar, not the site's top nav bar.
 *
 * Deliberately not the student/teacher Layout+NavBar: this is a workspace for
 * managing content (papers, schemes, resource books, topic tags), not a page in the
 * same flow a student or teacher moves through. It shares the site's look (the pale
 * blue room, dark glass, pill buttons) but leaves out the moving molecules.
 *
 * The sidebar already carries the name of the site, who is signed in and the way to
 * sign out, so there is no top bar repeating them.
 */
export function AdminLayout({ onSignOut, children }: { readonly onSignOut: () => void; readonly children: ReactNode }) {
  const { user } = useAuth();

  return (
    <div className="flex min-h-screen">
      <Backdrop moving={false} />
      <aside className="hero-sky sticky top-3 m-3 mr-0 flex h-[calc(100svh-1.5rem)] w-60 shrink-0 flex-col overflow-hidden rounded-[2rem] text-brand-100 shadow-2xl shadow-brand-900/30">
        <div className="flex items-center gap-3 px-5 pb-2 pt-6">
          <span aria-hidden="true" className="glass-ball flex size-9 shrink-0 items-center justify-center">
            <Logo className="size-4.5 text-white" />
          </span>
          <p className="text-sm font-semibold leading-tight tracking-tight text-white">
            A/L Chemistry
            <span className="block text-xs font-normal text-brand-200">Admin workspace</span>
          </p>
        </div>
        <nav aria-label="Admin sections" className="flex-1 space-y-1 overflow-y-auto px-3 pt-4">
          {SECTIONS.map((section) => (
            <NavLink
              key={section.to}
              to={section.to}
              end={section.end}
              className={({ isActive }) =>
                `block rounded-full px-4 py-2 text-sm transition ${
                  isActive
                    ? "bg-linear-to-b from-brand-400 to-brand-600 font-medium text-white shadow-lg shadow-black/30 inset-shadow-sm inset-shadow-white/25"
                    : "text-brand-100 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              {section.label}
            </NavLink>
          ))}
        </nav>

        <SidebarProfile user={user} onSignOut={onSignOut} />
      </aside>

      <main className="animate-page min-w-0 flex-1 p-3 sm:p-4">{children}</main>
    </div>
  );
}

/** The signed-in admin's profile and a way to sign out, anchored to the bottom of
 * the sidebar - where "Back to the main site" used to be. An admin does not need a
 * way back to the student/teacher site (see HomePage's own redirect for them), but
 * does need to see who they are signed in as and a direct way to sign out. */
function SidebarProfile({
  user,
  onSignOut,
}: {
  readonly user: { name: string; email: string } | null;
  readonly onSignOut: () => void;
}) {
  const initials = user ? getInitials(user.name) : "A";

  return (
    <div className="border-t border-white/10 px-3 py-4">
      <div className="flex items-center gap-2.5 px-2 py-1.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-linear-to-b from-brand-400 to-brand-600 text-xs font-semibold text-white ring-1 ring-white/30">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-white">{user?.name ?? "Admin"}</p>
          <p className="truncate text-xs text-brand-200">{user?.email ?? "Signed in with the admin key"}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={onSignOut}
        className="mt-1 flex w-full items-center gap-2 rounded-full px-3 py-2 text-sm text-brand-100 transition hover:bg-white/10 hover:text-white"
      >
        <svg viewBox="0 0 20 20" fill="none" className="size-4 shrink-0" aria-hidden="true">
          <path
            d="M7.5 3H4.5A1.5 1.5 0 0 0 3 4.5v11A1.5 1.5 0 0 0 4.5 17h3M13 13.5l3.5-3.5m0 0L13 6.5m3.5 3.5H7.5"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Sign out
      </button>
    </div>
  );
}

function getInitials(name: string): string {
  if (!name) return "A";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
