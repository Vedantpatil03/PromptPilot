import { useEffect, useRef, useState } from "react";
import AuthLayout from "./AuthLayout";
import { AuthField, PasswordField, AuthError, AuthSubmit } from "./AuthFields";
import { requestPasswordResetCode, completePasswordReset } from "../../services/passwordResetService";
import { remainingSeconds, formatCountdown } from "../../services/registrationClient";

export default function PasswordResetForm({ initialEmail = "", onBack, onComplete }) {
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [challenge, setChallenge] = useState(null);
  const [nextSendAt, setNextSendAt] = useState(0);
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(null);

  useEffect(() => () => pending.current?.abort(), []);
  useEffect(() => {
    if (!challenge && nextSendAt <= Date.now()) return;
    const clock = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(clock);
  }, [challenge, nextSendAt]);

  const remaining = challenge ? remainingSeconds(challenge.expiresAt, now) : 0;
  const cooldown = remainingSeconds(Math.max(nextSendAt, challenge?.resendAt || 0), now);

  function clearSecrets() { setCode(""); setPassword(""); setConfirmation(""); }

  async function run(operation, success, failure) {
    if (pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    setBusy(true);
    setError("");
    try {
      const result = await operation(controller.signal);
      if (!controller.signal.aborted) success(result);
    } catch (err) {
      if (!controller.signal.aborted) {
        failure?.(err);
        setError(err?.message || "Password recovery is temporarily unavailable.");
      }
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        if (!controller.signal.aborted) setBusy(false);
      }
    }
  }

  async function send(event) {
    event?.preventDefault();
    if (pending.current || Math.max(nextSendAt, challenge?.resendAt || 0) > Date.now()) return;
    const target = (challenge?.email || email).trim();
    if (!target) return setError("Enter your email address.");
    setChallenge(null);
    clearSecrets();
    await run(
      (signal) => requestPasswordResetCode(target, { signal }),
      (ticket) => {
        setEmail(ticket.email);
        setChallenge(ticket);
        setNextSendAt(ticket.resendAt);
        setNow(Date.now());
      },
      (failure) => {
        if ([429, 503].includes(failure?.status)) {
          setNextSendAt(Date.now() + 60_000); setNow(Date.now());
        }
      },
    );
  }

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    if (!challenge || remainingSeconds(challenge.expiresAt) === 0) {
      return setError("This code has expired. Request a new one.");
    }
    if (!/^[0-9]{6}$/.test(code)) return setError("Enter the six-digit recovery code.");
    if ([...password].length < 8 || [...password].length > 128) {
      return setError("Use a password between 8 and 128 characters.");
    }
    if (password !== confirmation) return setError("Passwords do not match.");
    const target = challenge.email;
    await run(
      (signal) => completePasswordReset({
        email: target, challengeId: challenge.challengeId, code, password,
      }, { signal }),
      (message) => { clearSecrets(); setChallenge(null); onComplete(message, target); },
      clearSecrets,
    );
  }

  return (
    <AuthLayout title={challenge ? "Choose a new password" : "Forgot password?"}
      description={challenge ? "Enter your email recovery code and choose a new password."
        : "Recover access to your email-verified PromptPilot account."}>
      <AuthError message={error} />
      {!challenge ? (
        <form onSubmit={send} className="space-y-4" aria-busy={busy}>
          <AuthField id="reset-email" label="Email address" name="email" type="email"
            required autoComplete="email" maxLength={254} disabled={busy}
            value={email} onChange={(e) => setEmail(e.target.value)} />
          {cooldown > 0 && !busy ? (
            <button type="submit" disabled className="btn-primary w-full opacity-60">
              Request a code in {formatCountdown(cooldown)}
            </button>
          ) : <AuthSubmit busy={busy} pendingLabel="Sending code...">Send recovery code</AuthSubmit>}
        </form>
      ) : (
        <form onSubmit={submit} className="space-y-4" aria-busy={busy}>
          <div className="rounded-xl border border-border bg-surface p-3 text-sm">
            <p>Recovery code requested for</p>
            <p className="break-all font-medium">{challenge.email}</p>
            <p className="mt-1 text-muted">Check your inbox or spam folder.</p>
            <button type="button" disabled={busy}
              className="mt-2 font-semibold text-primary-500 hover:underline"
              onClick={() => { setChallenge(null); clearSecrets(); setError(""); }}>Change email</button>
          </div>
          <AuthField id="reset-code" label="Six-digit recovery code" name="code" type="text"
            inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}
            required disabled={busy || remaining === 0} value={code}
            onChange={(e) => setCode(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))} />
          <PasswordField id="reset-password" label="New password" name="password"
            minLength={8} maxLength={128} autoComplete="new-password" required
            disabled={busy || remaining === 0} value={password}
            hint="At least 8 characters. A longer passphrase is recommended."
            onChange={(e) => setPassword(e.target.value)} />
          <PasswordField id="reset-confirmation" label="Confirm new password" name="confirmation"
            maxLength={128} autoComplete="new-password" required
            disabled={busy || remaining === 0} value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)} />
          <p className="text-xs text-muted">{remaining > 0 ? `Code expires in ${formatCountdown(remaining)}` : "Code expired. Request a new one."}</p>
          {remaining > 0 && <AuthSubmit busy={busy} pendingLabel="Updating password...">Reset password</AuthSubmit>}
          <button type="button" className="btn-secondary w-full" disabled={busy || cooldown > 0}
            onClick={send}>{cooldown > 0 ? `Resend in ${formatCountdown(cooldown)}` : "Send a new code"}</button>
        </form>
      )}
      <div className="text-center">
        <button type="button" className="text-sm font-semibold text-primary-500 hover:underline"
          onClick={() => { pending.current?.abort(); clearSecrets(); onBack(); }}>
          Back to sign in
        </button>
      </div>
    </AuthLayout>
  );
}
