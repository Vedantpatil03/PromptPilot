import test from "node:test";
import assert from "node:assert/strict";
import { createApiClient } from "../src/services/apiClient.js";
import { createPasswordResetClient } from "../src/services/passwordResetClient.js";

const BASE = "https://example.com/api/v1";
const ID = "A".repeat(43);
const data = { email: " person@example.com ", challengeId: ID, code: "001234", password: " a password " };
const response = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json" },
});

function harness(reply) {
  const calls = [];
  const client = createApiClient({baseUrl: BASE, fetchImpl: async (url, options) => {
    calls.push({url, options});
    return reply;
  }});
  return { calls, client, reset: createPasswordResetClient(client.authRequest) };
}

test("recovery availability from backend", async () => {
  assert.equal(await harness(response({ enabled: true })).reset.getStatus(), true);
  assert.equal(await harness(response({ enabled: false })).reset.getStatus(), false);
  await assert.rejects(harness(response({ enabled: "true" })).reset.getStatus());
});

test("OTP request uses private auth transport and does not expose password", async () => {
  const h = harness(response({ challenge_id: ID, expires_in: 590, resend_after: 50, code: "ignored" }));
  const ticket = await h.reset.start(data.email);
  assert.equal(ticket.challengeId, ID);
  assert.equal(ticket.email, "person@example.com");
  assert.equal(ticket.code, undefined);
  assert.equal(h.calls[0].url, BASE + "/auth/password-reset/start");
  assert.equal(h.calls[0].options.credentials, "include");
  assert.equal(h.calls[0].options.cache, "no-store");
  assert.equal(h.calls[0].options.redirect, "error");
  assert.deepEqual(JSON.parse(h.calls[0].options.body), {email:"person@example.com"});
});

test("invalid ticket fails closed", async () => {
  await assert.rejects(harness(response({ challenge_id: ID, expires_in: 0, resend_after: 50 })).reset.start(data.email));
});

test("reset preserves leading zero and exact password", async () => {
  const h = harness(response({message:"Processed.", token:"ignore"}));
  assert.equal(await h.reset.complete(data), "Processed.");
  assert.deepEqual(JSON.parse(h.calls[0].options.body), {
    email:"person@example.com", challenge_id:ID, code:"001234", password:data.password,
  });
});

test("invalid code and short password do not reach network", async () => {
  const h = harness(response({message:"Processed."}));
  for (const input of [{...data, code:"123"}, {...data,password:"short"}, {...data,challengeId:"wrong"}]) {
    await assert.rejects(h.reset.complete(input));
  }
  assert.equal(h.calls.length, 0);
});

test("unexpected response is not confirmation", async () => {
  await assert.rejects(harness(response({success:true})).reset.complete(data));
});

test("rate limiting does not expire session", async () => {
  const h = harness(response({detail:"wait"}, 429));
  let expired = 0;
  h.client.onUnauthorized(() => expired++);
  await assert.rejects(h.reset.start(data.email), { status:429 });
  assert.equal(expired, 0);
});

test("recovery endpoints cannot be used as private transport", async () => {
  const h = harness(response({message:"Processed."}));
  h.client.enable();
  assert.throws(() => h.client.apiRequest("/auth/password-reset/complete", {method:"POST"}), /authentication service/);
  assert.equal(h.calls.length, 0);
});
