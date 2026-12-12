import { Navigate, Outlet, useLocation } from "react-router";
import { useAuth } from "./AuthContext";

function FullPageStatus({ text }: { text: string }) {
  return (
    <div role="status" className="grid min-h-dvh place-items-center text-ink-soft">
      {text}
    </div>
  );
}

/** Only for signed-in users; others go to /login and come back afterwards. */
export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "loading") return <FullPageStatus text="Loading your applications…" />;
  if (status === "signed-out") {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <Outlet />;
}

/** Login and register pages: signed-in users skip straight to the app. */
export function PublicOnly() {
  const { status } = useAuth();

  if (status === "loading") return <FullPageStatus text="Loading…" />;
  if (status === "signed-in") return <Navigate to="/" replace />;
  return <Outlet />;
}
