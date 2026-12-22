import test from "node:test";
import assert from "node:assert/strict";
import { resolveApiBaseUrl } from "../src/config/apiBaseUrl.js";

test("local development keeps the existing API URL", () => {
  assert.equal(resolveApiBaseUrl({
    production: false, origin: "http://localhost:5173",
  }), "http://localhost:8000/api/v1");
});

test("production defaults to its own HTTPS origin", () => {
  assert.equal(resolveApiBaseUrl({
    production: true, origin: "https://promptpilot-demo.onrender.com",
  }), "https://promptpilot-demo.onrender.com/api/v1");
});

test("an explicit API URL still overrides the default", () => {
  assert.equal(resolveApiBaseUrl({
    configuredUrl: " https://api.example.com/api/v1/// ",
    production: true, origin: "https://example.com",
  }), "https://api.example.com/api/v1");
});

test("blank overrides use the same-origin production default", () => {
  assert.equal(resolveApiBaseUrl({
    configuredUrl: "  ", production: true,
    origin: "https://example.com/",
  }), "https://example.com/api/v1");
});

test("non-browser imports retain the local fallback", () => {
  assert.equal(resolveApiBaseUrl(), "http://localhost:8000/api/v1");
});
