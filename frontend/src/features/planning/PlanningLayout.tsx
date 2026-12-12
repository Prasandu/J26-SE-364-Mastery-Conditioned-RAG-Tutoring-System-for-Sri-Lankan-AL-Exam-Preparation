import { Outlet } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext";
import LoginPanel from "../../auth/LoginPanel";
import LoadingState from "../../components/LoadingState";
import NotificationBell from "./NotificationBell";

// Component 3 - Adaptive Study Planning (planning-service). Rendered inside the
// integrated app's Layout, so the site header, account menu and sign-out come
// from there. Its pages are listed under "Progress" in the main menu (see lib/nav),
// so the only thing this adds is the notification bell.

export default function PlanningLayout() {
  const { session, loading, configurationError, authError } = useAuth();

  if (loading) {
    return <LoadingState label="Checking your sign-in..." />;
  }
  if (!session) {
    return (
      <div>
        <LoginPanel authError={authError} configurationError={configurationError} />
      </div>
    );
  }

  return (
    <div className="relative">
      {/* The bell sits on the top corner of each page's banner. */}
      <div className="absolute right-3 top-3 z-20 rounded-full border border-white/70 bg-white/90 shadow-lg shadow-brand-900/20 backdrop-blur print:hidden">
        <NotificationBell />
      </div>
      <Outlet />
    </div>
  );
}
