import test from "node:test";
import assert from "node:assert/strict";

import { createApiClient } from "../src/services/apiClient.js";
import {
  canDeleteStoredTask,
  createTaskDeletionCoordinator,
  createTaskDeletionRequest,
  removeDeletedTaskResult,
} from "../src/services/taskDeletionClient.js";

const ID = "a".repeat(32);
const OTHER = "b".repeat(32);
const BASE = "http://localhost:8000/api/v1";

function transport(fetchImpl) {
  const client = createApiClient({ baseUrl: BASE, fetchImpl });
  return { client, remove: createTaskDeletionRequest(client.apiRequest) };
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
}

test("only real finished task records are eligible", () => {
  for (const status of ["completed", "partially_completed", "partially_failed", "failed"]) {
    assert.equal(canDeleteStoredTask({ task_id: ID, status }), true);
  }
  for (const status of ["running", "pending", "executing", null]) {
    assert.equal(canDeleteStoredTask({ task_id: ID, status }), false);
  }
  assert.equal(canDeleteStoredTask({ task_id: "demo-task-1", status: "completed" }), false);
  assert.equal(canDeleteStoredTask(null), false);
});

test("deletion validates IDs before contacting the server", async () => {
  let calls = 0;
  const remove = createTaskDeletionRequest(async () => { calls++; return null; });
  for (const invalid of [
    null, undefined, "demo-001", "../outside", "https://evil.example",
    ID + "\n", ID + "/", "A".repeat(32), ID + "?user=other", " " + ID,
  ]) {
    await assert.rejects(remove(invalid), /Invalid task ID/);
  }
  assert.equal(calls, 0);
});

test("DELETE uses the existing private transport, no user ID or request body", async () => {
  const calls = [];
  const { client, remove } = transport(async (url, options) => {
    calls.push({ url, options });
    return new Response(null, { status: 204 });
  });
  client.enable();
  await remove(ID);
  assert.equal(calls.length, 1);
  const { url, options } = calls[0];
  assert.equal(url, BASE + "/tasks/" + ID);
  assert.equal(options.method, "DELETE");
  assert.equal(options.credentials, "include");
  assert.equal(options.cache, "no-store");
  assert.equal(options.redirect, "error");
  assert.equal(options.body, undefined);
  assert.equal(options.headers.has("Authorization"), false);
});

test("unauthenticated deletion request never contacts backend", async () => {
  let calls = 0;
  const { remove } = transport(async () => { calls++; });
  await assert.rejects(remove(ID), { name: "AbortError" });
  assert.equal(calls, 0);
});

test("unexpected success response is not treated as deletion confirmation", async () => {
  const { client, remove } = transport(async () => Response.json({ success: false }));
  client.enable();
  await assert.rejects(remove(ID), /did not confirm/);
});

test("authorization, conflict and cleanup failures are not sign-out events", async () => {
  for (const status of [403, 404, 409, 503]) {
    let events = 0;
    const { client, remove } = transport(async () =>
      Response.json({ detail: "Request unavailable." }, { status }));
    client.onUnauthorized(() => events++);
    client.enable();
    await assert.rejects(remove(ID), (error) => error.status === status);
    assert.equal(events, 0);
  }
});

test("401 revokes the session and stops later deletion requests", async () => {
  let calls = 0;
  let events = 0;
  const { client, remove } = transport(async () => {
    calls++;
    return Response.json({ detail: "Unauthorized" }, { status: 401 });
  });
  client.onUnauthorized(() => events++);
  client.enable();
  await assert.rejects(remove(ID), (error) => error.status === 401);
  await assert.rejects(remove(OTHER), { name: "AbortError" });
  assert.equal(calls, 1);
  assert.equal(events, 1);
});

test("caller cancellation prevents an already-cancelled deletion request", async () => {
  let calls = 0;
  const { client, remove } = transport(async () => { calls++; });
  const aborter = new AbortController();
  aborter.abort();
  client.enable();
  await assert.rejects(remove(ID, { signal: aborter.signal }), { name: "AbortError" });
  assert.equal(calls, 0);
});

test("changing account scope rejects a late delete response", async () => {
  const response = deferred();
  const { client, remove } = transport(() => response.promise);
  client.enable();
  const pending = remove(ID);
  client.disable();
  client.enable();
  response.resolve(new Response(null, { status: 204 }));
  await assert.rejects(pending, { name: "AbortError" });
});

test("only the deleted task's workspace result is discarded", () => {
  const ownResult = { task_id: ID, generated_files: [] };
  const otherResult = { task_id: OTHER, generated_files: [] };
  assert.equal(removeDeletedTaskResult(ownResult, ID), null);
  assert.equal(removeDeletedTaskResult(otherResult, ID), otherResult);
  assert.equal(removeDeletedTaskResult(ownResult, "invalid"), ownResult);
  assert.equal(removeDeletedTaskResult(null, ID), null);
});

test("coordinator prevents double submit and reports confirmed deletion once", async () => {
  const response = deferred();
  const pending = [];
  const removed = [];
  let calls = 0;
  const coordinator = createTaskDeletionCoordinator({
    request: async () => { calls++; await response.promise; },
    onPending: (id) => pending.push(id),
    onRemoved: (...args) => removed.push(args),
  });
  const first = coordinator.remove(ID);
  await assert.rejects(coordinator.remove(OTHER), /already|in progress/);
  assert.equal(calls, 1);
  assert.deepEqual(removed, []);
  response.resolve();
  assert.deepEqual(await first, { outcome: "deleted" });
  assert.deepEqual(removed, [[ID, "deleted"]]);
  assert.deepEqual(pending, [ID, null]);
});

test("failed cleanup preserves task and allows a retry", async () => {
  let calls = 0;
  const removed = [];
  const pending = [];
  const coordinator = createTaskDeletionCoordinator({
    request: async () => {
      calls++;
      if (calls === 1) throw Object.assign(new Error("Retry"), { status: 503 });
    },
    onPending: (id) => pending.push(id),
    onRemoved: (...args) => removed.push(args),
  });
  await assert.rejects(coordinator.remove(ID), /Retry/);
  assert.deepEqual(removed, []);
  await coordinator.remove(ID);
  assert.deepEqual(removed, [[ID, "deleted"]]);
  assert.deepEqual(pending, [ID, null, ID, null]);
});

test("404 invalidates the unavailable record but is not a successful deletion", async () => {
  const removed = [];
  const coordinator = createTaskDeletionCoordinator({
    request: async () => { throw Object.assign(new Error("Not found"), { status: 404 }); },
    onRemoved: (...args) => removed.push(args),
  });
  assert.deepEqual(await coordinator.remove(ID), { outcome: "unavailable" });
  assert.deepEqual(removed, [[ID, "unavailable"]]);
});

test("provider disposal aborts the wait and never publishes a late result", async () => {
  const response = deferred();
  const removed = [];
  const pending = [];
  let signal;
  const coordinator = createTaskDeletionCoordinator({
    request: async (_id, options) => {
      signal = options.signal;
      await response.promise;
    },
    onPending: (id) => pending.push(id),
    onRemoved: (...args) => removed.push(args),
  });
  const request = coordinator.remove(ID);
  coordinator.dispose();
  assert.equal(signal.aborted, true);
  response.resolve();
  await assert.rejects(request, { name: "AbortError" });
  await assert.rejects(coordinator.remove(ID), { name: "AbortError" });
  assert.deepEqual(removed, []);
  assert.deepEqual(pending, [ID]);
});
