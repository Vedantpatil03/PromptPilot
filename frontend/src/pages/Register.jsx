import { useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../components/auth/AuthLayout";
import { AuthField, PasswordField, AuthError, AuthSubmit } from "../components/auth/AuthFields";
import { registerAccount } from "../services/authService";

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting.current) return;
    setError("");
    if (!fullName.trim()) return setError("Enter your full name.");
    if ([...password].length < 8 || [...password].length > 128) {
      return setError("Use a password between 8 and 128 characters.");
    }
    if (password !== confirmation) return setError("Passwords do not match.");
    submitting.current = true;
    setBusy(true);
    try {
      await registerAccount({ full_name: fullName, email, password });
      navigate("/login", { replace: true, state: {
        registrationComplete: true,
        returnTo: location.state?.returnTo,
      } });
    } catch (failure) {
      setError(failure?.message || "Unable to create an account. Please try again.");
    } finally {
      setPassword("");
      setConfirmation("");
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Create your account" description="Start using your own private AI workspace.">
      <form className="space-y-4" onSubmit={handleSubmit} aria-busy={busy}>
        <AuthError message={error} />
        <AuthField id="register-name" label="Full name" name="full_name" type="text"
          autoComplete="name" required maxLength={100} value={fullName}
          disabled={busy} onChange={(event) => setFullName(event.target.value)} />
        <AuthField id="register-email" label="Email address" name="email" type="email"
          autoComplete="email" placeholder="you@example.com" required maxLength={254}
          disabled={busy} value={email} onChange={(event) => setEmail(event.target.value)} />
        <PasswordField id="register-password" name="password" autoComplete="new-password"
          required minLength={8} maxLength={128} value={password}
          hint="Use at least 8 characters. A memorable passphrase works well."
          disabled={busy} onChange={(event) => setPassword(event.target.value)} />
        <PasswordField id="register-confirmation" name="password_confirmation" label="Confirm password"
          autoComplete="new-password" required maxLength={128} value={confirmation}
          disabled={busy} onChange={(event) => setConfirmation(event.target.value)} />
        <AuthSubmit busy={busy} pendingLabel="Creating account...">Create account</AuthSubmit>
      </form>
      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link to="/login" state={{ returnTo: location.state?.returnTo }}
          className="font-semibold text-primary-500 hover:underline">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
