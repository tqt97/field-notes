import { NextResponse } from "next/server";
import { revalidateTag, unstable_cache } from "next/cache";
import { cookies } from "next/headers";
import matter from "gray-matter";
import { COOKIE_NAME, validSession } from "@/lib/auth";
import { articleMarkdown, articleSlug } from "@/lib/admin-articles";
import { createArticle, listStoredArticles } from "@/lib/storage";
import { writeAuditEvent } from "@/lib/audit-log";
import {
  ARTICLE_BODY_LIMIT,
  InvalidJsonBodyError,
  RequestBodyTooLargeError,
  readJsonWithinLimit,
  requestOriginAllowed,
} from "@/lib/request-security";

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

export async function GET(req: Request) {
  if (!(await isAuthorized()))
    return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401, headers: privateHeaders });
  try {
    const url = new URL(req.url);
    const page = Math.max(1, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
    const pageSize = Math.min(
      50,
      Math.max(1, Number.parseInt(url.searchParams.get("pageSize") ?? "20", 10) || 20),
    );
    const query = url.searchParams.get("q")?.trim().toLocaleLowerCase("vi") ?? "";
    const allPosts = await getAdminPostRows();
    const matchedPosts = query
      ? allPosts.filter((post) =>
          `${post.title} ${post.slug} ${post.category}`.toLocaleLowerCase("vi").includes(query),
        )
      : allPosts;
    const total = matchedPosts.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    const safePage = Math.min(page, pages);
    const posts = matchedPosts.slice((safePage - 1) * pageSize, safePage * pageSize);
    return NextResponse.json(
      { posts, pagination: { page: safePage, pageSize, total, pages } },
      { headers: privateHeaders },
    );
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Không thể tải danh sách bài viết." },
      { status: 500, headers: privateHeaders },
    );
  }
}

export async function POST(req: Request) {
  if (!(await isAuthorized())) return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401 });
  if (!requestOriginAllowed(req))
    return NextResponse.json({ error: "Nguồn yêu cầu không hợp lệ." }, { status: 403 });
  try {
    try {
      const data = await readJsonWithinLimit<unknown>(req, ARTICLE_BODY_LIMIT);
      const slug = articleSlug(data);
      const markdown = articleMarkdown(data, slug);
      const result = await createArticle(slug, markdown);
      revalidateTag("posts");
      await writeAuditEvent({ action: "article.create", success: true, slug });
      return NextResponse.json({ ...result, slug }, { status: 201 });
    } catch (error) {
      if (error instanceof RequestBodyTooLargeError)
        return NextResponse.json({ error: "Nội dung bài viết vượt quá giới hạn 256 KB." }, { status: 413 });
      if (error instanceof InvalidJsonBodyError)
        return NextResponse.json({ error: "Yêu cầu không hợp lệ." }, { status: 400 });
      throw error;
    }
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
