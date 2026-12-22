/** Narrow client for registration status and one-time email verification. */

const MODES = new Set(["disabled", "local", "verified"]);
const CHALLENGE_ID = /^[A-Za-z0-9_-]{43}$/;
const CODE = /^[0-9]{6}$/;

function requiredText(value, max, label) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max) {
    throw new Error(`Invalid ${label}.`);
  }
  return value.trim();
}

function checkTicket(value) {
  if (!value || typeof value.challenge_id !== "string" ||
      !CHALLENGE_ID.test(value.challenge_id) ||
      !Number.isInteger(value.expires_in) || value.expires_in < 1 || value.expires_in > 600 ||
      !Number.isInteger(value.resend_after) || value.resend_after < 0 || value.resend_after > 60) {
    throw new Error("The server returned an invalid or expired verification challenge.");
  }
  return {
    challenge_id: value.challenge_id,
    expires_in: value.expires_in,
    resend_after: value.resend_after,
  };
}

export function createRegistrationClient(authRequest) {
  return {
    async getMode({ signal } = {}) {
      const data = await authRequest("/auth/registration/status", { method: "GET", signal });
      if (!MODES.has(data?.mode)) throw new Error("Registration status is unavailable.");
      return data.mode;
    },

    async start(email, { signal } = {}) {
      email = requiredText(email, 254, "email address");
      const data = await authRequest("/auth/registration/start", {
        method: "POST", signal, body: JSON.stringify({ email }),
      });
      return checkTicket(data);
    },

    async complete({ email, fullName, password, challengeId, code }, { signal } = {}) {
      email = requiredText(email, 254, "email address");
      fullName = requiredText(fullName, 100, "full name");
      if (typeof password !== "string" || [...password].length < 8 || [...password].length > 128) {
        throw new Error("Use a password between 8 and 128 characters.");
      }
      if (typeof challengeId !== "string" || !CHALLENGE_ID.test(challengeId) ||
          typeof code !== "string" || !CODE.test(code)) {
        throw new Error("Enter the six-digit verification code.");
      }
      const data = await authRequest("/auth/registration/complete", {
        method: "POST", signal,
        body: JSON.stringify({
          email, full_name: fullName, password, challenge_id: challengeId, code,
        }),
      });
      if (typeof data?.message !== "string" || !data.message.trim()) {
        throw new Error("Registration confirmation could not be verified. Try signing in.");
      }
      // No automatic login or returned credentials.
      return { message: data.message };
    },
  };
}

export function createChallengeState(ticket, email, now = Date.now()) {
  const valid = checkTicket(ticket);
  return {
    challengeId: valid.challenge_id,
    email: requiredText(email, 254, "email address"),
    expiresAt: now + valid.expires_in * 1000,
    resendAt: now + valid.resend_after * 1000,
  };
}

export function remainingSeconds(deadline, now = Date.now()) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function formatCountdown(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
