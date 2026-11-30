import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { COOKIE_NAME, validSession } from "@/lib/auth";
import { articleMarkdown, parseStoredArticle } from "@/lib/admin-articles";
import { deleteArticle, readStoredArticle, updateArticle } from "@/lib/storage";

export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store" };

async function isAuthorized() {
  const jar = await cookies();
  return validSession(jar.get(COOKIE_NAME)?.value);
}

function validSlug(slug: string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await isAuthorized()))
    return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401, headers: privateHeaders });
  const { slug } = await params;
  if (!validSlug(slug))
    return NextResponse.json({ error: "Slug không hợp lệ." }, { status: 400, headers: privateHeaders });
  try {
    const article = await readStoredArticle(slug);
    if (!article)
      return NextResponse.json(
        { error: "Không tìm thấy bài viết." },
        { status: 404, headers: privateHeaders },
      );
    return NextResponse.json(
      { article: parseStoredArticle(slug, article.markdown) },
      { headers: privateHeaders },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Không thể đọc bài viết." },
      { status: 500, headers: privateHeaders },
    );
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await isAuthorized())) return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401 });
  const { slug } = await params;
  if (!validSlug(slug)) return NextResponse.json({ error: "Slug không hợp lệ." }, { status: 400 });
  try {
    let data: unknown;
    try {
      data = await req.json();
    } catch {
      return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
    }
    const markdown = articleMarkdown(data, slug);
    const result = await updateArticle(slug, markdown);
    revalidateTag("posts");
    return NextResponse.json({ ...result, slug });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Không thể cập nhật bài viết.";
    if (message === "Article not found.")
      return NextResponse.json({ error: "Không tìm thấy bài viết." }, { status: 404 });
    const isInputError = [
      "Tiêu đề và nội dung không được để trống.",
      "Dữ liệu bài viết không hợp lệ.",
      "Ngày đăng không hợp lệ.",
      "Slug chỉ gồm chữ thường, số và dấu gạch ngang.",
      "Cover phải là đường dẫn trong site hoặc URL HTTPS từ host được khai báo trong IMAGE_HOSTS.",
    ].includes(message);
    return NextResponse.json({ error: message }, { status: isInputError ? 400 : 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await isAuthorized())) return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401 });
  const { slug } = await params;
  if (!validSlug(slug)) return NextResponse.json({ error: "Slug không hợp lệ." }, { status: 400 });
  try {
    const result = await deleteArticle(slug);
    revalidateTag("posts");
    return NextResponse.json({ ...result, slug });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Không thể xóa bài viết.";
    if (message === "Article not found.")
      return NextResponse.json({ error: "Không tìm thấy bài viết." }, { status: 404 });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
