import { Navigate } from "react-router-dom";

import { useAuth } from "@/hooks/useAuth";

import { LandingPage } from "./home/LandingPage";
import { StudentHome } from "./home/StudentHome";

/** The page at "/" - not the papers list, which lives at /papers. */
export function HomePage() {
  const { user } = useAuth();

  // An admin has no use for the student/teacher landing page - straight to their
  // own workspace, however they got to "/" (not just right after logging in).
  if (user?.role === "admin") {
    return <Navigate to="/admin" replace />;
  }

  // A signed-in student gets their own day, not the welcome pitch.
  if (user?.role === "student") {
    return <StudentHome user={user} />;
  }

  return <LandingPage user={user} />;
}
