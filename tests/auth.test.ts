import assert from "node:assert/strict";
import test from "node:test";
import { makeSession, validSession } from "../src/lib/auth.ts";

test("session token is valid with the configured password", () => {
  process.env.ADMIN_PASSWORD = "test-password";
  const token = makeSession();
  assert.equal(validSession(token), true);
});

test("session token rejects tampering and missing configuration", () => {
  process.env.ADMIN_PASSWORD = "test-password";
  const token = makeSession();
  assert.equal(validSession(`${token}x`), false);
  delete process.env.ADMIN_PASSWORD;
  assert.equal(validSession(token), false);
});
