import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { MailCheck } from "lucide-react";
import AuthLayout from "../components/auth/AuthLayout";
import { AuthField, PasswordField, AuthError, AuthSubmit } from "../components/auth/AuthFields";
import { useRegistrationMode } from "../hooks/useRegistrationMode";
import { registerAccount } from "../services/authService";
import { sendRegistrationCode, createVerifiedAccount } from "../services/registrationService";
import { createChallengeState, formatCountdown, remainingSeconds } from "../services/registrationClient";

export default function Register() {
  const navigate = useNavigate();
  const location = useLocation();
  const { loading, mode, error: modeError, retry } = useRegistrationMode();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState(null);
  const [nextSendAt, setNextSendAt] = useState(0);
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const activeRequest = useRef(null);

  useEffect(() => () => activeRequest.current?.abort(), []);
  useEffect(() => {
    if (!challenge && nextSendAt <= Date.now()) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [challenge, nextSendAt]);

  const verified = mode === "verified";
  const expirySeconds = challenge ? remainingSeconds(challenge.expiresAt, now) : 0;
  const resendSeconds = remainingSeconds(Math.max(challenge?.resendAt || 0, nextSendAt), now);
  const expired = Boolean(challenge && expirySeconds === 0);

  function clearSensitiveFields() {
    setCode("");
    setPassword("");
    setConfirmation("");
  }

  function changeEmail() {
    if (activeRequest.current) return;
    setChallenge(null);
    clearSensitiveFields();
    setError("");
    // Preserve the advisory cooldown to avoid repeated submissions.
  }

  function finish() {
    clearSensitiveFields();
    setChallenge(null);
    navigate("/login", {
      replace: true,
      state: { registrationComplete: true, returnTo: location.state?.returnTo },
    });
  }

  async function runRequest(operation, onSuccess, { onFailure, onFinish } = {}) {
    if (activeRequest.current) return;
    const controller = new AbortController();
    activeRequest.current = controller;
    setBusy(true);
    setError("");
    try {
      const result = await operation(controller.signal);
      if (!controller.signal.aborted) onSuccess(result);
    } catch (failure) {
      if (!controller.signal.aborted) {
        onFailure?.(failure);
        setError(failure?.message || "Unable to complete registration. Please try again.");
      }
    } finally {
      if (activeRequest.current === controller) {
        activeRequest.current = null;
        if (!controller.signal.aborted) {
          onFinish?.();
          setBusy(false);
        }
      }
    }
  }

  async function sendCode(event) {
    event?.preventDefault();
    if (!verified || activeRequest.current ||
        Math.max(challenge?.resendAt || 0, nextSendAt) > Date.now()) return;
    const address = (challenge?.email || email).trim();
    if (!address) return setError("Enter your email address.");

    clearSensitiveFields();
    // A resend may invalidate the previous challenge even if delivery fails.
    // Never submit the old ticket again after attempting a resend.
    setChallenge(null);
    await runRequest(
      (signal) => sendRegistrationCode(address, { signal }),
      (ticket) => {
        const current = Date.now();
        const next = createChallengeState(ticket, address, current);
        setChallenge(next);
        setNextSendAt(next.resendAt);
        setEmail(address);
        setNow(current);
      },
      {
        onFailure: (failure) => {
          if (failure?.status === 429 || failure?.status === 503) {
            const current = Date.now();
            setNextSendAt(current + 60_000);
            setNow(current);
          }
        },
      },
    );
  }

  async function complete(event) {
    event.preventDefault();
    if (activeRequest.current || (mode !== "local" && !verified)) return;
    if (!fullName.trim()) return setError("Enter your full name.");
    if ([...password].length < 8 || [...password].length > 128) {
      return setError("Use a password between 8 and 128 characters.");
    }
    if (password !== confirmation) return setError("Passwords do not match.");

    if (verified) {
      if (!challenge || remainingSeconds(challenge.expiresAt) === 0) {
        return setError("The verification code has expired. Request a new code.");
      }
      if (!/^[0-9]{6}$/.test(code)) return setError("Enter the six-digit code.");
      await runRequest(
        (signal) => createVerifiedAccount({
          email: challenge.email,
          fullName,
          password,
          challengeId: challenge.challengeId,
          code,
        }, { signal }),
        finish,
        { onFinish: clearSensitiveFields },
      );
      return;
    }

    // Preserve the existing local-only registration endpoint.
    // The service's legacy signature doesn't accept an abort signal;
    // runRequest still ignores its late result after unmount.
    await runRequest(
      () => registerAccount({ full_name: fullName, email, password }),
      finish,
      { onFinish: clearSensitiveFields },
    );
  }

  const loginLink = (
    <p className="text-center text-sm text-muted">
      Already have an account?{" "}
      <Link to="/login" state={{ returnTo: location.state?.returnTo }}
        className="font-semibold text-primary-500 hover:underline">Sign in</Link>
    </p>
  );

  const accountFields = (
    <>
      <AuthField id="register-name" label="Full name" name="full_name" type="text"
        autoComplete="name" required maxLength={100} value={fullName}
        disabled={busy} onChange={(event) => setFullName(event.target.value)} />
      <PasswordField id="register-password" name="password" autoComplete="new-password"
        required minLength={8} maxLength={128} value={password}
        hint="Use at least 8 characters. A longer passphrase is recommended."
        disabled={busy} onChange={(event) => setPassword(event.target.value)} />
      <PasswordField id="register-confirmation" name="password_confirmation" label="Confirm password"
        autoComplete="new-password" required maxLength={128} value={confirmation}
        disabled={busy} onChange={(event) => setConfirmation(event.target.value)} />
    </>
  );

  return (
    <AuthLayout title={verified && challenge ? "Verify your email" : "Create your account"}
      description={verified && !challenge ? "Enter your email address to receive a verification code."
        : verified ? "Enter the code and choose a password for your private workspace."
        : "Start using your own private AI workspace."}>
      {loading ? (
        <p role="status" className="text-sm text-muted">Checking registration availability...</p>
      ) : modeError ? (
        <div className="space-y-3">
          <AuthError message={modeError} />
          <button type="button" className="btn-secondary w-full" onClick={retry}>Try again</button>
        </div>
      ) : mode === "disabled" ? (
        <p role="status" className="rounded-xl border border-border bg-surface p-4 text-sm text-muted">
          Public registration is currently unavailable. Existing users can sign in.
        </p>
      ) : verified && !challenge ? (
        <form className="space-y-4" onSubmit={sendCode} aria-busy={busy}>
          <AuthError message={error} />
          <AuthField id="register-email" label="Email address" name="email" type="email"
            autoComplete="email" placeholder="you@example.com" required maxLength={254}
            disabled={busy} value={email} onChange={(event) => setEmail(event.target.value)} />
          {resendSeconds > 0 && !busy ? (
            <button type="submit" disabled className="btn-primary w-full opacity-60">
              Request a code in {formatCountdown(resendSeconds)}
            </button>
          ) : (
            <AuthSubmit busy={busy} pendingLabel="Sending code...">Send verification code</AuthSubmit>
          )}
        </form>
      ) : verified && challenge ? (
        <form className="space-y-4" onSubmit={complete} aria-busy={busy}>
          <AuthError message={error} />
          <div className="flex items-start gap-3 rounded-xl border border-primary-500/20 bg-primary-500/5 p-3">
            <MailCheck className="mt-1 shrink-0 text-primary-500" size={20} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">Code sent to</p>
              <p className="break-all text-sm text-muted">{challenge.email}</p>
              <button type="button" disabled={busy} onClick={changeEmail}
                className="mt-2 text-xs font-semibold text-primary-500 hover:underline disabled:opacity-60">Change email</button>
            </div>
          </div>
          <AuthField id="registration-code" label="Verification code" name="code" type="text"
            inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}
            placeholder="000000" required disabled={busy || expired} value={code}
            onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, "").slice(0, 6))} />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <p className={expired ? "text-red-500" : "text-muted"}>
              {expired ? "Code expired. Request a new code." : `Expires in ${formatCountdown(expirySeconds)}`}
            </p>
            <button type="button" disabled={busy || resendSeconds > 0} onClick={() => void sendCode()}
              className="font-semibold text-primary-500 hover:underline disabled:cursor-not-allowed disabled:opacity-50">
              {resendSeconds > 0 ? `Resend in ${formatCountdown(resendSeconds)}` : "Resend code"}
            </button>
          </div>
          {accountFields}
          {expired ? (
            <button type="submit" disabled className="btn-primary w-full opacity-60">Code expired</button>
          ) : (
            <AuthSubmit busy={busy} pendingLabel="Verifying and creating account...">
              Verify and create account
            </AuthSubmit>
          )}
        </form>
      ) : mode === "local" ? (
        <form className="space-y-4" onSubmit={complete} aria-busy={busy}>
          <AuthError message={error} />
          <AuthField id="register-email" label="Email address" name="email" type="email"
            autoComplete="email" placeholder="you@example.com" required maxLength={254}
            disabled={busy} value={email} onChange={(event) => setEmail(event.target.value)} />
          {accountFields}
          <AuthSubmit busy={busy} pendingLabel="Creating account...">Create account</AuthSubmit>
        </form>
      ) : null}
      {loginLink}
    </AuthLayout>
  );
}
