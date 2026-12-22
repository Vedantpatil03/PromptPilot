/** Resolve an absolute base URL while keeping local and explicit overrides. */
export function resolveApiBaseUrl({ configuredUrl, production, origin } = {}) {
  const override = configuredUrl?.trim();
  if (override) return override.replace(/\/+$/, "");

  if (production && origin) {
    return `${origin.replace(/\/+$/, "")}/api/v1`;
  }

  return "http://localhost:8000/api/v1";
}
