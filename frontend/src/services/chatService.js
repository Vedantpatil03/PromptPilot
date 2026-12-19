import { apiRequest } from "./api";

// Send a single prompt. The registered endpoint does not accept
// conversation history or file attachments.
export function sendMessage({ prompt }, { signal } = {}) {
  return apiRequest("/chat", {
    method: "POST",
    body: JSON.stringify({ prompt }),
    signal,
  });
}
