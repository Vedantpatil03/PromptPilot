import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { TaskProvider } from "../../context/TaskContext";
import MainLayout from "../layout/MainLayout";

// Only known application routes can be used as post-login destinations.
function safeReturnTo(path) {
  if (typeof path !== "string") return "/";
  const allowed = new Set(["/", "/chat", "/tasks", "/agents", "/history", "/files", "/settings"]);
  return allowed.has(path) || /^\/history\/[a-f0-9]{32}$/.test(path) ? path : "/";
}

function SessionScreen() {
  const { status, error, restoreSession, signOut } = useAuth();
  const signingOut = status === "signing-out";
  const signOutError = status === "signout-error";
  const hasError = status === "error" || signOutError;
  const message = signingOut ? "Signing out..." : signOutError
    ? "Sign out could not be confirmed." : hasError
    ? "Unable to verify your session." : "Checking your session...";

  return (
    <main className="flex h-dvh overflow-y-auto items-center justify-center bg-background p-6 text-foreground">
      <div className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-surface p-7 text-center">
        <ShieldCheck size={36} className="mx-auto text-primary-500" aria-hidden="true" />
        <h1 className="text-lg font-semibold" role={hasError ? "alert" : "status"}>{message}</h1>
        {error && <p className="break-words text-sm text-muted">{error}</p>}
        {!hasError && <div aria-hidden="true" className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-border border-t-primary-500" />}
        {!signingOut && (
          <button type="button" className="btn-secondary w-full"
            onClick={() => signOutError ? void signOut() : void restoreSession()}>
            {signOutError ? "Retry sign out" : "Check session again"}
          </button>
        )}
      </div>
    </main>
  );
}

export function GuestRoute() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === "authenticated") {
    return <Navigate to={safeReturnTo(location.state?.returnTo)} replace />;
  }
  if (status !== "anonymous") return <SessionScreen />;
  return <Outlet />;
}

export function ProtectedRoute() {
  const { status, user, revision } = useAuth();
  const location = useLocation();
  if (status === "anonymous") {
    return <Navigate to="/login" replace state={{ returnTo: safeReturnTo(location.pathname) }} />;
  }
  if (status !== "authenticated" || !user) return <SessionScreen />;

  // Unmount all private pages, task drafts, and active requests after a
  // session transition. Theme and sidebar preference are not private data.
  return (
    <TaskProvider key={`${user.user_id}:${revision}`}>
      <MainLayout />
    </TaskProvider>
  );
}
