import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { COOKIE_NAME, makeSession } from "@/lib/auth";
export async function POST(req: Request) {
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
  if (!matches) return NextResponse.json({ error: "Mật khẩu không đúng." }, { status: 401 });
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
