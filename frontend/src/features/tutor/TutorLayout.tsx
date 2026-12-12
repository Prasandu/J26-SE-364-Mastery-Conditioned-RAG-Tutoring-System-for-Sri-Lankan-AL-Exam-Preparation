import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "@/auth/AuthContext";
import LoginPanel from "@/auth/LoginPanel";
import LoadingState from "@/components/LoadingState";

import "./tutor.css";

// Component 4 - Cognitive Support & Tutoring (services/tutor).
// Its pages are listed under "AI tutor" in the main menu (see lib/nav), so there is
// no second menu here. The site already has a home page, a profile page and a
// sign-out button, so the tutor has none of its own. The Dashboard page stays
// reachable at /tutor/dashboard but, as in the original tutor app, is not in the menu.
export function TutorLayout() {
  const { session, loading, authError, configurationError } = useAuth();

  if (loading) {
    return <LoadingState label="Checking your sign-in..." />;
  }
  if (!session) {
    return <LoginPanel authError={authError} configurationError={configurationError} />;
  }

  return (
    <section aria-label="AI tutor">
      <Outlet />
    </section>
  );
}

/** /tutor opens the chat, keeping what a link passed along (topic, level, question). */
export function TutorIndex() {
  const { search } = useLocation();
  return <Navigate to={{ pathname: "/tutor/chat", search }} replace />;
}
