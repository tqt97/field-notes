import { NextResponse } from "next/server";
import { COOKIE_NAME } from "@/lib/auth";
import { requestOriginAllowed } from "@/lib/request-security";
export async function POST(req: Request) {
  if (!requestOriginAllowed(req))
    return NextResponse.json({ error: "Nguồn yêu cầu không hợp lệ." }, { status: 403 });
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE_NAME);
  return res;
}
