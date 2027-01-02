import { Outlet, useLocation } from "react-router-dom";

import { useAuth } from "@/hooks/useAuth";

import { Backdrop } from "./Backdrop";
import { Footer } from "./Footer";
import { NavBar } from "./NavBar";

const SIGN_IN_PAGES = new Set(["/login", "/register"]);

/** The first part of a path: "/tutor/chat" gives "tutor". */
function sectionOf(pathname: string): string {
  return pathname.split("/")[1] ?? "";
}

export function Layout() {
  const { pathname } = useLocation();
  const { user } = useAuth();

  // The welcome page has its own 3D picture, and a paper being answered needs calm.
  const welcome = pathname === "/" && user?.role !== "student";
  const answering = pathname.startsWith("/attempts/");
  // The lab draws its own 3D scene: two at once would be heavy.
  const inLab = pathname === "/lab";
  // Sign in and sign up fill the window on their own: the form sits in the middle,
  // with no footer to push it out of sight.
  const signingIn = SIGN_IN_PAGES.has(pathname);

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip text-slate-900">
      <Backdrop moving={!welcome && !answering && !inLab} />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>
      <NavBar wide={!inLab} />
      <main
        id="main"
        // The lab keeps its own width.
        className={`mx-auto w-full flex-1 px-4 sm:px-6 ${inLab ? "max-w-6xl" : "max-w-[100rem]"} ${
          signingIn ? "flex flex-col justify-center py-4" : "py-8 sm:py-10"
        }`}
      >
        {/* A new key per section, so each one rises into place when it opens. There is
            no Back button: the menu reaches every part, and the browser has its own. */}
        <div key={sectionOf(pathname)} className="animate-page">
          <Outlet />
        </div>
      </main>
      {!signingIn && <Footer wide={!inLab} />}
    </div>
  );
}
