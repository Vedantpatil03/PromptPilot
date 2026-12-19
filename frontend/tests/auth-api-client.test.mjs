// Run with Node 22+: node --test tests/auth-api-client.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { createApiClient, ApiError } from "../src/services/apiClient.js";

const BASE = "http://localhost:8000/api/v1";
const FILE = BASE + "/files/download/" + "a".repeat(32) + "/notes.txt";
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json" },
});

function makeClient(response = json({ success: true })) {
  const calls = [];
  const client = createApiClient({
    baseUrl: BASE,
    fetchImpl: async (url, options) => { calls.push({ url, options }); return response; },
  });
  return { client, calls };
}

test("private requests cannot run before session verification", async () => {
  const { client, calls } = makeClient();
  await assert.rejects(client.apiRequest("/tasks/history"), { name: "AbortError" });
  assert.equal(calls.length, 0);
});

test("auth login includes cookies and prevents caching or redirects", async () => {
  const { client, calls } = makeClient();
  await client.authRequest("/auth/login", { method: "POST", body: "{}" });
  assert.equal(calls[0].url, BASE + "/auth/login");
  const { options } = calls[0];
  assert.equal(options.credentials, "include");
  assert.equal(options.cache, "no-store");
  assert.equal(options.redirect, "error");
  assert.equal(options.headers.get("Content-Type"), "application/json");
});

test("authorized private APIs use credentials and preserve query parameters", async () => {
  const { client, calls } = makeClient();
  client.enable();
  assert.deepEqual(await client.apiRequest("/tasks/history?page=1"), { success: true });
  assert.equal(calls[0].url, BASE + "/tasks/history?page=1");
  assert.equal(calls[0].options.credentials, "include");
});

test("multipart requests let the browser set the boundary", async () => {
  const { client, calls } = makeClient();
  const form = new FormData();
  form.append("prompt", "Test");
  client.enable();
  await client.apiRequest("/tasks/execute", { method: "POST", body: form, headers: { "Content-Type": "bad" } });
  assert.equal(calls[0].options.body, form);
  assert.equal(calls[0].options.headers.has("Content-Type"), false);
});

test("request options cannot disable cookie or cache protections", async () => {
  const { client, calls } = makeClient();
  client.enable();
  await client.apiRequest("/agents", { credentials: "omit", cache: "force-cache", redirect: "follow", headers: { Authorization: "not-used" } });
  assert.equal(calls[0].options.credentials, "include");
  assert.equal(calls[0].options.cache, "no-store");
  assert.equal(calls[0].options.redirect, "error");
  assert.equal(calls[0].options.headers.has("Authorization"), false);
});

test("private 401 revokes request scope and signals auth context once", async () => {
  const { client, calls } = makeClient(json({ detail: "Authentication required." }, 401));
  let expired = 0;
  client.onUnauthorized(() => expired++);
  client.enable();
  await assert.rejects(client.apiRequest("/agents"), { name: "ApiError", status: 401 });
  assert.equal(expired, 1);
  await assert.rejects(client.apiRequest("/tasks/history"), { name: "AbortError" });
  assert.equal(calls.length, 1);
});

test("invalid login is a form error, not a private-session event", async () => {
  const { client } = makeClient(json({ detail: "Invalid email or password." }, 401));
  let expired = 0;
  client.onUnauthorized(() => expired++);
  await assert.rejects(client.authRequest("/auth/login"), { message: "Invalid email or password.", status: 401 });
  assert.equal(expired, 0);
});

test("403 and 404 preserve authorization errors without signing out", async () => {
  for (const status of [403, 404]) {
    const { client } = makeClient(json({ detail: "Not available." }, status));
    let expired = 0;
    client.onUnauthorized(() => expired++);
    client.enable();
    await assert.rejects(client.apiRequest("/tasks/some-id"), { status });
    assert.equal(expired, 0);
  }
});

test("disable invalidates an in-flight response, even if fetch ignores abort", async () => {
  let resolve;
  const client = createApiClient({ baseUrl: BASE, fetchImpl: () => new Promise((r) => { resolve = r; }) });
  client.enable();
  const pending = client.apiRequest("/tasks/history");
  client.disable();
  client.enable();
  resolve(json({ tasks: ["old account data"] }));
  await assert.rejects(pending, { name: "AbortError" });
});

test("caller-provided cancellation is respected", async () => {
  const { client, calls } = makeClient();
  const controller = new AbortController();
  client.enable();
  controller.abort();
  await assert.rejects(client.apiRequest("/agents", { signal: controller.signal }), { name: "AbortError" });
  assert.equal(calls.length, 0);
});

test("file retrieval returns a blob and includes the session cookie", async () => {
  const { client, calls } = makeClient(new Response("hello", { headers: { "Content-Type": "text/plain" } }));
  client.enable();
  const blob = await client.fetchPrivateBlob(FILE);
  assert.equal(await blob.text(), "hello");
  assert.equal(calls[0].options.credentials, "include");
  assert.equal(calls[0].options.cache, "no-store");
  assert.equal(calls[0].options.redirect, "error");
});

test("file download 401 invalidates session", async () => {
  const { client } = makeClient(json({ detail: "Authentication required." }, 401));
  let expired = 0;
  client.onUnauthorized(() => expired++);
  client.enable();
  await assert.rejects(client.fetchPrivateBlob(FILE), { status: 401 });
  assert.equal(expired, 1);
});

test("untrusted endpoint and file URLs are rejected before fetch", () => {
  const { client, calls } = makeClient();
  client.enable();
  for (const path of ["https://other.example", "//other.example", "/../outside", "/auth/me"]) {
    assert.throws(() => client.apiRequest(path), ApiError);
  }
  for (const url of ["https://other.example/api/v1/files/download/x", BASE + "/agents", FILE + "?query=bad"]) {
    assert.throws(() => client.fetchPrivateBlob(url), ApiError);
  }
  assert.equal(calls.length, 0);
});

test("auth service rejects any non-auth endpoint", () => {
  const { client, calls } = makeClient();
  assert.throws(() => client.authRequest("/tasks/history"), ApiError);
  assert.equal(calls.length, 0);
});
