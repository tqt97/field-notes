import { NextResponse } from "next/server";
import { revalidateTag, unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import matter from "gray-matter";
import { COOKIE_NAME, validSession } from "@/lib/auth";
import { articleMarkdown, articleSlug } from "@/lib/admin-articles";
import { createArticle, listStoredArticles } from "@/lib/storage";

export const runtime = "nodejs";
const privateHeaders = { "Cache-Control": "private, no-store" };

const getAdminPostRows = unstable_cache(
  async () => {
    const articles = await listStoredArticles();
    return articles
      .map(({ slug, markdown }) => {
        const { data } = matter(markdown);
        return {
          slug,
          title: String(data.title ?? slug),
          date:
            data.date instanceof Date
              ? data.date.toISOString().slice(0, 10)
              : String(data.date ?? "").slice(0, 10),
          category: String(data.category ?? "Ghi chép"),
          published: data.published !== false,
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, "vi"));
  },
  ["admin-post-rows"],
  { revalidate: 60, tags: ["posts"] },
);

async function isAuthorized() {
  const jar = await cookies();
  return validSession(jar.get(COOKIE_NAME)?.value);
}

export async function GET() {
  if (!(await isAuthorized()))
    return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401, headers: privateHeaders });
  try {
    const posts = await getAdminPostRows();
    return NextResponse.json({ posts }, { headers: privateHeaders });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Không thể tải danh sách bài viết." },
      { status: 500, headers: privateHeaders },
    );
  }
}

export async function POST(req: Request) {
  if (!(await isAuthorized())) return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401 });
  try {
    let data: unknown;
    try {
      data = await req.json();
    } catch {
      return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
    }
    const slug = articleSlug(data);
    const markdown = articleMarkdown(data, slug);
    const result = await createArticle(slug, markdown);
    revalidateTag("posts");
    return NextResponse.json({ ...result, slug }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Không thể tạo bài viết.";
    const isConflict =
      message.includes("already exists") || (error as NodeJS.ErrnoException).code === "EEXIST";
    const isInputError = [
      "Tiêu đề và nội dung không được để trống.",
      "Dữ liệu bài viết không hợp lệ.",
      "Ngày đăng không hợp lệ.",
      "Slug chỉ gồm chữ thường, số và dấu gạch ngang.",
      "Cover phải là đường dẫn trong site hoặc URL HTTPS từ host được khai báo trong IMAGE_HOSTS.",
    ].includes(message);
    return NextResponse.json(
      { error: isConflict ? "Slug này đã được dùng. Hãy chọn slug khác." : message },
      { status: isConflict ? 409 : isInputError ? 400 : 500 },
    );
  }
}
