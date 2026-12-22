import { createChallengeState } from "./registrationClient.js";

const ID = /^[A-Za-z0-9_-]{43}$/;
const CODE = /^[0-9]{6}$/;
function address(value) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > 254) {
    throw new Error("Enter a valid email address.");
  }
  return value.trim();
}

export function createPasswordResetClient(authRequest) {
  return {
    async getStatus({ signal } = {}) {
      const data = await authRequest("/auth/password-reset/status", { method: "GET", signal });
      if (typeof data?.enabled !== "boolean") throw new Error("Recovery availability is unknown.");
      return data.enabled;
    },
    async start(email, { signal } = {}) {
      email = address(email);
      const ticket = await authRequest("/auth/password-reset/start", {
        method: "POST", signal, body: JSON.stringify({ email }),
      });
      return createChallengeState(ticket, email);
    },
    async complete({ email, challengeId, code, password }, { signal } = {}) {
      email = address(email);
      if (typeof challengeId !== "string" || !ID.test(challengeId) ||
          typeof code !== "string" || !CODE.test(code)) {
        throw new Error("Enter the six-digit recovery code.");
      }
      if (typeof password !== "string" || [...password].length < 8 || [...password].length > 128) {
        throw new Error("Use a password between 8 and 128 characters.");
      }
      const result = await authRequest("/auth/password-reset/complete", {
        method: "POST", signal,
        body: JSON.stringify({ email, challenge_id: challengeId, code, password }),
      });
      if (typeof result?.message !== "string" || !result.message.trim()) {
        throw new Error("Recovery confirmation could not be verified. Try signing in.");
      }
      return result.message;
    },
  };
}
