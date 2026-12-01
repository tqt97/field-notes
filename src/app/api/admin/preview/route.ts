import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE_NAME, validSession } from "@/lib/auth";
import { renderMarkdown } from "@/lib/markdown";
import {
  PREVIEW_BODY_LIMIT,
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonWithinLimit,
  requestOriginAllowed,
} from "@/lib/request-security";

export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store" };

export async function POST(req: Request) {
  if (!requestOriginAllowed(req))
    return NextResponse.json(
      { error: "Nguồn yêu cầu không hợp lệ." },
      { status: 403, headers: privateHeaders },
    );
  const jar = await cookies();
  if (!validSession(jar.get(COOKIE_NAME)?.value))
    return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401, headers: privateHeaders });

  let content: unknown;
  try {
    content = (await readJsonWithinLimit<{ content?: unknown }>(req, PREVIEW_BODY_LIMIT)).content;
  } catch (error) {
    if (error instanceof RequestBodyTooLargeError)
      return NextResponse.json({ error: "Nội dung xem trước vượt quá giới hạn 200 KB." }, { status: 413 });
    if (error instanceof InvalidJsonBodyError)
      return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
    return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
  }
  if (typeof content !== "string")
    return NextResponse.json({ error: "Nội dung Markdown không hợp lệ." }, { status: 400 });
  if (Buffer.byteLength(content, "utf8") > 200_000)
    return NextResponse.json({ error: "Nội dung xem trước vượt quá giới hạn 200 KB." }, { status: 413 });

  try {
    const { html } = await renderMarkdown(content);
    return NextResponse.json({ html }, { headers: privateHeaders });
  } catch {
    return NextResponse.json({ error: "Không thể tạo bản xem trước." }, { status: 400 });
  }
}
