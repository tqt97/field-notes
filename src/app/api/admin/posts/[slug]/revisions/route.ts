import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { COOKIE_NAME, validSession } from "@/lib/auth";
import { readJsonWithinLimit, requestOriginAllowed } from "@/lib/request-security";
import { listArticleRevisions, restoreArticleRevision } from "@/lib/storage";

export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store" };

async function authorized() {
  const jar = await cookies();
  return validSession(jar.get(COOKIE_NAME)?.value);
}

function validSlug(slug: string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await authorized())) return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401 });
  const { slug } = await params;
  if (!validSlug(slug)) return NextResponse.json({ error: "Slug không hợp lệ." }, { status: 400 });
  return NextResponse.json({ revisions: await listArticleRevisions(slug) }, { headers: privateHeaders });
}

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await authorized())) return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401 });
  if (!requestOriginAllowed(request))
    return NextResponse.json({ error: "Nguồn yêu cầu không hợp lệ." }, { status: 403 });
  const { slug } = await params;
  if (!validSlug(slug)) return NextResponse.json({ error: "Slug không hợp lệ." }, { status: 400 });
  try {
    const data = await readJsonWithinLimit<{ filename?: unknown; revision?: unknown }>(request, 10_000);
    if (typeof data.filename !== "string")
      return NextResponse.json({ error: "Revision không hợp lệ." }, { status: 400 });
    const result = await restoreArticleRevision(
      slug,
      data.filename,
      typeof data.revision === "string" ? data.revision : undefined,
    );
    return NextResponse.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Không thể khôi phục revision.";
    if (message === "Article conflict.")
      return NextResponse.json({ error: "Bài viết đã thay đổi ở nơi khác." }, { status: 409 });
    if (message === "Invalid revision filename.")
      return NextResponse.json({ error: "Revision không hợp lệ." }, { status: 400 });
    return NextResponse.json({ error: "Không thể khôi phục revision." }, { status: 500 });
  }
}
