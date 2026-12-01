import assert from "node:assert/strict";
import test from "node:test";
import {
  bodyWithinLimit,
  readJsonWithinLimit,
  requestOriginAllowed,
  RequestBodyTooLargeError,
} from "../src/lib/request-security.ts";
import { consumeRateLimit, resetRateLimit } from "../src/lib/rate-limit.ts";

test("rate limit blocks after the configured number of attempts and can reset", () => {
  const key = `test-${Date.now()}`;
  assert.equal(consumeRateLimit(key, 2, 60_000).allowed, true);
  assert.equal(consumeRateLimit(key, 2, 60_000).allowed, true);
  assert.equal(consumeRateLimit(key, 2, 60_000).allowed, false);
  resetRateLimit(key);
  assert.equal(consumeRateLimit(key, 2, 60_000).allowed, true);
});

test("request security validates body size and same-origin requests", () => {
  const request = new Request("http://localhost:3000/api/admin/posts", {
    method: "POST",
    headers: { origin: "http://localhost:3000", "content-length": "10" },
  });
  assert.equal(bodyWithinLimit(request, 10), true);
  assert.equal(bodyWithinLimit(request, 9), false);
  assert.equal(requestOriginAllowed(request), true);
  const crossOrigin = new Request("http://localhost:3000/api/admin/posts", {
    method: "POST",
    headers: { origin: "https://attacker.example" },
  });
  assert.equal(requestOriginAllowed(crossOrigin), false);
});

test("raw body limits work even when Content-Length is missing", async () => {
  const request = new Request("http://localhost:3000/api/admin/posts", {
    method: "POST",
    body: JSON.stringify({ content: "1234567890" }),
  });
  await assert.rejects(readJsonWithinLimit(request, 10), RequestBodyTooLargeError);
});
