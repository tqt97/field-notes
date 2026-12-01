import matter from "gray-matter";
import { coversEnabled, socialImagesEnabled } from "@/lib/constants";
import { isAllowedCover } from "@/lib/image-hosts";

function todayInVietnam() {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export type ArticleFields = {
  title: string;
  slug?: string;
  description: string;
  category: string;
  tags: string;
  date: string;
  content: string;
  cover: string;
  updated: string;
  published: boolean;
  revision?: string;
};

export function articleSlug(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return "";
  return String((input as Record<string, unknown>).slug ?? "")
    .trim()
    .toLowerCase();
}

export function articleMarkdown(input: unknown, slug: string) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Dữ liệu bài viết không hợp lệ.");
  const data = input as Partial<ArticleFields>;
  const title = String(data.title ?? "").trim();
  const description = String(data.description ?? "").trim();
  const category = String(data.category ?? "").trim() || "Ghi chép";
  const date = String(data.date ?? "");
  const content = String(data.content ?? "").trim();
  const tags = String(data.tags ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const cover = String(data.cover ?? "").trim();

  if (!title || !content) throw new Error("Tiêu đề và nội dung không được để trống.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Ngày đăng không hợp lệ.");
  const parsedDate = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date)
    throw new Error("Ngày đăng không hợp lệ.");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
    throw new Error("Slug chỉ gồm chữ thường, số và dấu gạch ngang.");
  if ((coversEnabled() || socialImagesEnabled()) && !isAllowedCover(cover))
    throw new Error(
      "Cover phải là đường dẫn trong site hoặc URL HTTPS từ host được khai báo trong IMAGE_HOSTS.",
    );

  const optionalMetadata = [
    data.updated ? `updated: ${JSON.stringify(data.updated)}` : "",
    (coversEnabled() || socialImagesEnabled()) && cover ? `cover: ${JSON.stringify(cover)}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return `---\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(description)}\ndate: ${JSON.stringify(date)}\ncategory: ${JSON.stringify(category)}\ntags: ${JSON.stringify(tags)}\n${optionalMetadata ? `${optionalMetadata}\n` : ""}published: ${data.published !== false}\n---\n\n${content}\n`;
}

export function parseStoredArticle(slug: string, markdown: string, revision = "") {
  const { data, content } = matter(markdown);
  return {
    title: String(data.title ?? slug),
    slug,
    description: String(data.description ?? ""),
    category: String(data.category ?? "Ghi chép"),
    tags: Array.isArray(data.tags) ? data.tags.map(String).join(", ") : "",
    date:
      data.date instanceof Date
        ? data.date.toISOString().slice(0, 10)
        : String(data.date ?? todayInVietnam()).slice(0, 10),
    content: content.trim(),
    cover: coversEnabled() || socialImagesEnabled() ? String(data.cover ?? "") : "",
    updated:
      data.updated instanceof Date
        ? data.updated.toISOString().slice(0, 10)
        : String(data.updated ?? "").slice(0, 10),
    published: data.published !== false,
    revision,
  };
}
