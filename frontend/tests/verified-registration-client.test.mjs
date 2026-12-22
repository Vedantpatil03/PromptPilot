import test from "node:test";
import assert from "node:assert/strict";
import { createApiClient } from "../src/services/apiClient.js";
import {
  createRegistrationClient, createChallengeState, remainingSeconds, formatCountdown,
} from "../src/services/registrationClient.js";

const BASE = "https://promptpilot.example/api/v1";
const ID = "A".repeat(43);
const ticket = { challenge_id: ID, expires_in: 598, resend_after: 58 };
const valid = {
  fullName: "  Test User ", email: " new@example.com ",
  password: " a long passphrase ", challengeId: ID, code: "012345",
};
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json" },
});

function harness(response) {
  const calls = [];
  const client = createApiClient({
    baseUrl: BASE,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return typeof response === "function" ? response(url, options) : response;
    },
  });
  return { registration: createRegistrationClient(client.authRequest), calls, client };
}

test("registration mode comes from the backend", async () => {
  for (const mode of ["disabled", "local", "verified"]) {
    const { registration, calls } = harness(json({ mode }));
    assert.equal(await registration.getMode(), mode);
    assert.equal(calls[0].url, BASE + "/auth/registration/status");
    assert.equal(calls[0].options.method, "GET");
    assert.equal(calls[0].options.cache, "no-store");
  }
});

test("unknown or missing mode fails closed", async () => {
  for (const response of [{}, { mode: true }, { mode: "public" }, null]) {
    const { registration } = harness(json(response));
    await assert.rejects(registration.getMode(), /status is unavailable/);
  }
});

test("OTP start sends only the requested email, with protected transport", async () => {
  const { registration, calls } = harness(json({ ...ticket, code: "never-retained" }));
  assert.deepEqual(await registration.start(" new@example.com "), ticket);
  assert.equal(calls[0].url, BASE + "/auth/registration/start");
  assert.deepEqual(JSON.parse(calls[0].options.body), { email: "new@example.com" });
  assert.equal(calls[0].options.credentials, "include");
  assert.equal(calls[0].options.cache, "no-store");
  assert.equal(calls[0].options.redirect, "error");
});

test("invalid ticket responses are never accepted", async () => {
  for (const response of [
    { ...ticket, challenge_id: "bad" }, { ...ticket, expires_in: 601 },
    { ...ticket, expires_in: 0 }, { ...ticket, resend_after: -1 },
    { ...ticket, resend_after: "60" }, null,
  ]) {
    const { registration } = harness(json(response));
    await assert.rejects(registration.start("a@example.com"), /invalid or expired/);
  }
});

test("completion binds exact challenge, leading-zero OTP and untrimmed password", async () => {
  const { registration, calls } = harness(json({ message: "Processed.", session: "not-retained" }));
  assert.deepEqual(await registration.complete(valid), { message: "Processed." });
  assert.equal(calls[0].url, BASE + "/auth/registration/complete");
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    full_name: "Test User", email: "new@example.com", password: valid.password,
    challenge_id: ID, code: "012345",
  });
  assert.equal(calls[0].options.headers.has("Authorization"), false);
});

test("malformed codes and challenge IDs cannot reach server", async () => {
  const { registration, calls } = harness(json({ message: "never" }));
  for (const input of [
    { ...valid, code: "12345" }, { ...valid, code: "１２３４５６" },
    { ...valid, code: 123456 }, { ...valid, challengeId: "bad" },
    { ...valid, password: "short" },
  ]) await assert.rejects(registration.complete(input));
  assert.equal(calls.length, 0);
});

test("invalid completion success body fails closed", async () => {
  const { registration } = harness(json({ success: true }));
  await assert.rejects(registration.complete(valid), /confirmation could not be verified/);
});

test("rate limiting remains a form error and never expires private session", async () => {
  const { registration, client } = harness(json({ detail: "Wait before requesting another code." }, 429));
  let expired = 0;
  client.onUnauthorized(() => expired++);
  await assert.rejects(registration.start("a@example.com"), { status: 429 });
  assert.equal(expired, 0);
});

test("registration auth allowlist does not accept other endpoints", () => {
  const { client, calls } = harness(json({}));
  for (const path of [
    "/auth/registration/unknown", "/auth/registration/start?extra=1",
    "/tasks/execute", "https://untrusted.example/registration/start",
  ]) assert.throws(() => client.authRequest(path));
  assert.equal(calls.length, 0);
});

test("registration route cannot be used as private API transport", () => {
  const { client, calls } = harness(json({}));
  client.enable();
  assert.throws(() => client.apiRequest("/auth/registration/start"));
  assert.equal(calls.length, 0);
});

test("aborted registration request cannot publish even late results", async () => {
  let resolve;
  const client = createApiClient({
    baseUrl: BASE,
    fetchImpl: () => new Promise((r) => { resolve = r; }),
  });
  const registration = createRegistrationClient(client.authRequest);
  const controller = new AbortController();
  const pending = registration.start("a@example.com", { signal: controller.signal });
  controller.abort();
  resolve(json(ticket));
  await assert.rejects(pending, { name: "AbortError" });
});

test("challenge countdown is based on the returned remaining lifetime", () => {
  const challenge = createChallengeState(ticket, " new@example.com ", 1000);
  assert.deepEqual(challenge, {
    challengeId: ID, email: "new@example.com", expiresAt: 599000, resendAt: 59000,
  });
  assert.equal(remainingSeconds(challenge.expiresAt, 1000), 598);
  assert.equal(remainingSeconds(challenge.expiresAt, 598999), 1);
  assert.equal(remainingSeconds(challenge.expiresAt, 599000), 0);
  assert.equal(remainingSeconds(challenge.resendAt, 60000), 0);
  assert.equal(formatCountdown(598), "9:58");
  assert.equal(formatCountdown(60), "1:00");
});
