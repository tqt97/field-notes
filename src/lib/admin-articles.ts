import matter from "gray-matter";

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
};

export function articleMarkdown(data: ArticleFields, slug: string) {
  const title = data.title.trim();
  const description = data.description.trim();
  const category = data.category.trim() || "Ghi chép";
  const date = data.date;
  const content = data.content.trim();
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

  const optionalMetadata = [
    data.updated ? `updated: ${JSON.stringify(data.updated)}` : "",
    cover ? `cover: ${JSON.stringify(cover)}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return `---\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(description)}\ndate: ${JSON.stringify(date)}\ncategory: ${JSON.stringify(category)}\ntags: ${JSON.stringify(tags)}\n${optionalMetadata ? `${optionalMetadata}\n` : ""}published: ${data.published !== false}\n---\n\n${content}\n`;
}

export function parseStoredArticle(slug: string, markdown: string) {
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
        : String(data.date ?? new Date().toISOString().slice(0, 10)).slice(0, 10),
    content: content.trim(),
    cover: String(data.cover ?? ""),
    updated:
      data.updated instanceof Date
        ? data.updated.toISOString().slice(0, 10)
        : String(data.updated ?? "").slice(0, 10),
    published: data.published !== false,
  };
}
