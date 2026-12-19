// Run with Node 22+: node --test tests/authenticated-image-preview.test.mjs
// The tiny header-only fixtures test MIME/signature handling, not image decoding.
import test from "node:test";
import assert from "node:assert/strict";
import { createApiClient } from "../src/services/apiClient.js";
import {
  canPreviewImage, validatePreviewBlob, startImagePreview, MAX_PREVIEW_BYTES,
} from "../src/services/imagePreview.js";

const BASE = "http://localhost:8000/api/v1";
const FILE = BASE + "/files/download/" + "a".repeat(32) + "/chart.png";
const PNG = [137, 80, 78, 71, 13, 10, 26, 10];
const JPEG = [255, 216, 255, 224];
const imageBlob = (header = PNG, type = "image/png") =>
  new Blob([Uint8Array.from(header)], { type });

function harness(fetchBlob, { fileUrl = FILE, fileName = "chart.png" } = {}) {
  const seen = { ready: [], errors: [], created: [], revoked: [] };
  const request = startImagePreview({
    fileUrl, fileName, fetchBlob,
    onReady: (url) => seen.ready.push(url),
    onError: (error) => seen.errors.push(error),
    createObjectURL: (blob) => {
      seen.created.push(blob);
      return "blob:mock-preview";
    },
    revokeObjectURL: (url) => seen.revoked.push(url),
  });
  return { request, seen };
}

test("only PNG and JPEG file extensions are eligible", () => {
  for (const name of ["chart.png", "PHOTO.JPG", "chart.jpeg"]) {
    assert.equal(canPreviewImage({ file_name: name }), true);
  }
  for (const name of ["svg.svg", "report.pdf", "chart", "png", null]) {
    assert.equal(canPreviewImage({ file_name: name }), false);
  }
});

test("PNG with matching MIME and header is accepted", async () => {
  const blob = imageBlob();
  assert.equal(await validatePreviewBlob(blob, "chart.png"), blob);
});

test("JPEG with matching extension, MIME and header is accepted", async () => {
  const blob = imageBlob(JPEG, "image/jpeg");
  assert.equal(await validatePreviewBlob(blob, "photo.JPG"), blob);
});

test("empty, wrong MIME and mismatched signatures are rejected", async () => {
  for (const blob of [
    new Blob([], { type: "image/png" }),
    imageBlob(PNG, "text/html"),
    imageBlob(JPEG, "image/png"),
    imageBlob(PNG, "image/svg+xml"),
    imageBlob([137, 80], "image/png"),
  ]) {
    await assert.rejects(validatePreviewBlob(blob, "chart.png"));
  }
});

test("oversized images are rejected before creating a preview", async () => {
  const blob = new Blob([new Uint8Array(MAX_PREVIEW_BYTES + 1)], { type: "image/png" });
  await assert.rejects(validatePreviewBlob(blob, "chart.png"), /too large/);
});

test("successful preview creates one temporary URL and releases it once", async () => {
  const { request, seen } = harness(async () => imageBlob());
  await request.done;
  assert.deepEqual(seen.ready, ["blob:mock-preview"]);
  assert.equal(seen.created.length, 1);
  assert.equal(seen.errors.length, 0);
  request.dispose();
  request.dispose();
  assert.deepEqual(seen.revoked, ["blob:mock-preview"]);
});

test("malformed response is never exposed as an object URL", async () => {
  const { request, seen } = harness(async () => new Blob(["<html>"], { type: "text/html" }));
  await request.done;
  assert.equal(seen.created.length, 0);
  assert.equal(seen.ready.length, 0);
  assert.equal(seen.errors.length, 1);
  request.dispose();
});

test("cancel aborts its fetch and ignores late resolution", async () => {
  let resolve, suppliedSignal;
  const { request, seen } = harness((url, { signal }) => {
    suppliedSignal = signal;
    return new Promise((r) => { resolve = r; });
  });
  request.dispose();
  assert.equal(suppliedSignal.aborted, true);
  resolve(imageBlob());
  await request.done;
  assert.equal(seen.created.length, 0);
  assert.equal(seen.ready.length, 0);
  assert.equal(seen.errors.length, 0);
});

test("cancel ignores a late rejection from the transport", async () => {
  let reject;
  const { request, seen } = harness(() => new Promise((_, r) => { reject = r; }));
  request.dispose();
  reject(new Error("Network response arrived late"));
  await request.done;
  assert.equal(seen.errors.length, 0);
});

test("real private transport uses credentials, no caching and no redirects", async () => {
  const calls = [];
  const client = createApiClient({
    baseUrl: BASE,
    fetchImpl: async (url, options) => {
      calls.push({ url, options });
      return new Response(Uint8Array.from(PNG), { headers: { "Content-Type": "image/png" } });
    },
  });
  client.enable();
  const { request, seen } = harness(client.fetchPrivateBlob);
  await request.done;
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, FILE);
  assert.equal(calls[0].options.credentials, "include");
  assert.equal(calls[0].options.cache, "no-store");
  assert.equal(calls[0].options.redirect, "error");
  assert.deepEqual(seen.ready, ["blob:mock-preview"]);
  request.dispose();
});

test("unauthenticated private transport never contacts the server", async () => {
  let called = 0;
  const client = createApiClient({ baseUrl: BASE, fetchImpl: async () => { called++; } });
  const { request, seen } = harness(client.fetchPrivateBlob);
  await request.done;
  assert.equal(called, 0);
  assert.equal(seen.created.length, 0);
  assert.equal(seen.errors[0].name, "AbortError");
});

test("401 expires the private session and creates no preview URL", async () => {
  let expired = 0;
  const client = createApiClient({
    baseUrl: BASE,
    fetchImpl: async () => new Response('{"detail":"Authentication required."}', { status: 401 }),
  });
  client.onUnauthorized(() => expired++);
  client.enable();
  const { request, seen } = harness(client.fetchPrivateBlob);
  await request.done;
  assert.equal(expired, 1);
  assert.equal(seen.errors[0].status, 401);
  assert.equal(seen.created.length, 0);
});

test("foreign or missing file 403/404 produces no preview", async () => {
  for (const status of [403, 404]) {
    const client = createApiClient({
      baseUrl: BASE,
      fetchImpl: async () => new Response('{"detail":"Not found"}', { status }),
    });
    client.enable();
    const { request, seen } = harness(client.fetchPrivateBlob);
    await request.done;
    assert.equal(seen.errors[0].status, status);
    assert.equal(seen.created.length, 0);
  }
});

test("a session switch rejects an in-flight old-account image", async () => {
  let resolve;
  const client = createApiClient({
    baseUrl: BASE,
    fetchImpl: () => new Promise((r) => { resolve = r; }),
  });
  client.enable();
  const { request, seen } = harness(client.fetchPrivateBlob);
  client.disable();
  client.enable();
  resolve(new Response(Uint8Array.from(PNG), { headers: { "Content-Type": "image/png" } }));
  await request.done;
  assert.equal(seen.created.length, 0);
  assert.equal(seen.errors[0].name, "AbortError");
});

test("wrong-origin or non-download paths never reach the server", async () => {
  let called = 0;
  const client = createApiClient({ baseUrl: BASE, fetchImpl: async () => { called++; } });
  client.enable();
  for (const fileUrl of ["https://other.example/api/v1/files/download/chart.png", BASE + "/agents", FILE + "?unsafe=1"]) {
    const { request, seen } = harness(client.fetchPrivateBlob, { fileUrl });
    await request.done;
    assert.equal(seen.created.length, 0);
    assert.equal(seen.errors.length, 1);
  }
  assert.equal(called, 0);
});
