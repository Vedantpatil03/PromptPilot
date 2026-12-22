import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import { AuthField, PasswordField, AuthError, AuthSubmit } from "../components/auth/AuthFields";
import { useAuth } from "../context/AuthContext";
import { useRegistrationMode } from "../hooks/useRegistrationMode";
import PasswordResetForm from "../components/auth/PasswordResetForm";
import { getPasswordResetStatus } from "../services/passwordResetService";

export default function Login() {
  const { signIn } = useAuth();
  const location = useLocation();
  const { mode } = useRegistrationMode();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const [resetAvailable, setResetAvailable] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [resetNotice, setResetNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getPasswordResetStatus({ signal: controller.signal })
      .then((enabled) => { if (!controller.signal.aborted) setResetAvailable(enabled); })
      .catch(() => { if (!controller.signal.aborted) setResetAvailable(false); });
    return () => controller.abort();
  }, []);


  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setError("");
    setBusy(true);
    try {
      await signIn({ email, password });
    } catch (failure) {
      setError(failure?.message || "Unable to sign in. Please try again.");
    } finally {
      setPassword("");
      submitting.current = false;
      setBusy(false);
    }
  }

  if (recovering) {
    return <PasswordResetForm initialEmail={email}
      onBack={() => setRecovering(false)}
      onComplete={(message, address) => {
        setEmail(address);
        setPassword("");
        setResetNotice(message);
        setRecovering(false);
      }} />;
  }

  return (
    <AuthLayout title="Welcome back" description="Sign in to access your PromptPilot workspace.">
      {location.state?.registrationComplete && (
        <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm">
          Registration request processed. Sign in to continue.
        </p>
      )}
      {resetNotice && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm">{resetNotice}</p>}
      <form className="space-y-5" onSubmit={handleSubmit} aria-busy={busy}>
        <AuthError message={error} />
        <AuthField id="login-email" label="Email address" name="email" type="email"
          autoComplete="username" placeholder="you@example.com" required maxLength={254}
          disabled={busy} value={email} onChange={(event) => setEmail(event.target.value)} />
        <PasswordField id="login-password" name="password" autoComplete="current-password"
          required maxLength={128} disabled={busy} value={password}
          onChange={(event) => setPassword(event.target.value)} />
        {resetAvailable && (
          <div className="text-right">
            <button type="button" disabled={busy}
              className="text-sm font-semibold text-primary-500 hover:underline"
              onClick={() => { setPassword(""); setError(""); setResetNotice(""); setRecovering(true); }}>
              Forgot password?
            </button>
          </div>
        )}
        <AuthSubmit busy={busy} pendingLabel="Signing in...">Sign in</AuthSubmit>
      </form>
      {(mode === "local" || mode === "verified") && (
        <p className="text-center text-sm text-muted">
          New to PromptPilot?{" "}
          <Link to="/register" state={{ returnTo: location.state?.returnTo }}
            className="font-semibold text-primary-500 hover:underline">Create an account</Link>
        </p>
      )}
    </AuthLayout>
  );
}
