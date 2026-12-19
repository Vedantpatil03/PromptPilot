import { ApiError, authRequest } from "./api";

function requireUser(user) {
  if (!user || typeof user.user_id !== "string" || !user.user_id ||
      typeof user.full_name !== "string" || typeof user.email !== "string" ||
      user.role !== "user" || user.is_active !== true) {
    throw new ApiError("The authentication service returned an invalid account.");
  }
  // Keep only UI-required data. No credentials or authentication token.
  return {
    user_id: user.user_id,
    full_name: user.full_name,
    email: user.email,
    role: user.role,
    email_verified: user.email_verified === true,
  };
}

export async function registerAccount({ full_name, email, password }) {
  return authRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify({ full_name: full_name.trim(), email: email.trim(), password }),
  });
}

export async function signInAccount({ email, password }) {
  const result = await authRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email: email.trim(), password }),
  });
  return requireUser(result?.user);
}

export async function getCurrentAccount({ signal } = {}) {
  return requireUser(await authRequest("/auth/me", { signal }));
}

export async function signOutAccount() {
  return authRequest("/auth/logout", { method: "POST" });
}
