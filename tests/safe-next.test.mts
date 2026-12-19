import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeNextPath } from "../src/lib/safe-next.ts";

test("sanitizeNextPath keeps same-site paths and query strings", () => {
  assert.equal(sanitizeNextPath("/2d"), "/2d");
  assert.equal(sanitizeNextPath("/2d?tab=links"), "/2d?tab=links");
  assert.equal(sanitizeNextPath("/2d#music"), "/2d#music");
  assert.equal(sanitizeNextPath("  /2d  "), "/2d");
});

test("sanitizeNextPath rejects open-redirect payloads", () => {
  assert.equal(sanitizeNextPath("//evil.com"), "");
  assert.equal(sanitizeNextPath("/\\evil.com"), "");
  assert.equal(sanitizeNextPath("\\\\evil.com"), "");
  assert.equal(sanitizeNextPath("https://evil.com"), "");
  assert.equal(sanitizeNextPath("javascript:alert(1)"), "");
  assert.equal(sanitizeNextPath(""), "");
  assert.equal(sanitizeNextPath(null), "");
  assert.equal(sanitizeNextPath(123), "");
  assert.equal(sanitizeNextPath("/2d\nLocation: https://evil.com"), "");
});

test("sanitizeNextPath rejects auth loops", () => {
  assert.equal(sanitizeNextPath("/login"), "");
  assert.equal(sanitizeNextPath("/register?next=/2d"), "");
  assert.equal(sanitizeNextPath("/api/auth/oauth/discord"), "");
});

test("sanitizeNextPath rejects oversized values", () => {
  assert.equal(sanitizeNextPath("/" + "a".repeat(600)), "");
});
