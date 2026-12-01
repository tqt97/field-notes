import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { COOKIE_NAME, makeSession } from "@/lib/auth";
import { writeAuditEvent } from "@/lib/audit-log";
import { requestOriginAllowed } from "@/lib/request-security";
import { consumeDistributedRateLimit, resetDistributedRateLimit } from "@/lib/rate-limit";
export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const rate = await consumeDistributedRateLimit(`login:${ip}`, 8, 15 * 60 * 1000);
  if (!rate.allowed)
    return NextResponse.json(
      { error: "Quá nhiều lần đăng nhập thất bại. Hãy thử lại sau." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfter) } },
    );
  if (!requestOriginAllowed(req))
    return NextResponse.json({ error: "Nguồn yêu cầu không hợp lệ." }, { status: 403 });
  let password: unknown;
  try {
    password = (await req.json()).password;
  } catch {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
  }
  const expected = process.env.ADMIN_PASSWORD;
  const providedBuffer = typeof password === "string" ? Buffer.from(password) : Buffer.alloc(0);
  const expectedBuffer = Buffer.from(expected ?? "");
  const matches =
    Boolean(expected) &&
    providedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(providedBuffer, expectedBuffer);
  if (!matches) {
    await writeAuditEvent({ action: "login", success: false, ip });
    return NextResponse.json({ error: "Mật khẩu không đúng." }, { status: 401 });
  }
  await resetDistributedRateLimit(`login:${ip}`);
  await writeAuditEvent({ action: "login", success: true, ip });
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, makeSession(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
