import { createHmac, timingSafeEqual } from "node:crypto";
export const COOKIE_NAME = "blog_admin";
function signature(value: string) {
  return createHmac("sha256", process.env.ADMIN_PASSWORD ?? "")
    .update(value)
    .digest("hex");
}
export function makeSession() {
  const payload = `${Date.now() + 1000 * 60 * 60 * 24 * 7}`;
  return `${payload}.${signature(payload)}`;
}
export function validSession(token?: string) {
  if (!token || !process.env.ADMIN_PASSWORD) return false;
  const [payload, sig] = token.split(".");
  const expiresAt = Number(payload);
  if (!payload || !sig || !Number.isSafeInteger(expiresAt) || expiresAt < Date.now()) return false;
  const expected = signature(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
