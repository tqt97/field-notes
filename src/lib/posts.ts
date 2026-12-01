import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { unstable_cache } from "next/cache";
import { BLOG_CONFIG } from "@/lib/blog-config";
import { normalizeCover } from "@/lib/image-hosts";

export type Post = {
  slug: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  category: string;
  tags: string[];
  cover?: string;
  published: boolean;
  readingTime: number;
  wordCount: number;
  content: string;
};
export type PostSummary = Omit<Post, "content" | "published">;
type StoredPostSummary = PostSummary & Pick<Post, "published">;
const contentDir = path.join(process.cwd(), "content/posts");
export function isValidPostDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
function normalizeDate(value: unknown) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString().slice(0, 10);
  const date = String(value ?? "").trim();
  if (isValidPostDate(date)) return date;
  const parsed = new Date(date);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().slice(0, 10);
}
function readTime(content: string) {
  return Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 220));
}
function comparePosts(
  a: Pick<Post, "date" | "updated" | "title" | "slug">,
  b: Pick<Post, "date" | "updated" | "title" | "slug">,
) {
  const { sortBy, sortDirection } = BLOG_CONFIG.listing;
  const aValue = String(a[sortBy] ?? "").toLocaleLowerCase("vi");
  const bValue = String(b[sortBy] ?? "").toLocaleLowerCase("vi");
  if (!aValue && bValue) return 1;
  if (aValue && !bValue) return -1;
  const result = aValue.localeCompare(bValue, "vi");
  if (result !== 0) return sortDirection === "asc" ? result : -result;
  return a.slug.localeCompare(b.slug, "vi");
}
function tokenizeSearch(value: string) {
  return [
    ...new Set(
      value
        .toLocaleLowerCase("vi")
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .trim()
        .split(/\s+/)
        .filter(Boolean),
    ),
  ];
}
function parsePost(slug: string, raw: string): Post {
  const { data, content } = matter(raw);
  return {
    slug,
    title: String(data.title ?? slug),
    description: String(data.description ?? ""),
    date: normalizeDate(data.date),
    updated: data.updated ? normalizeDate(data.updated) : undefined,
    category: String(data.category ?? "General"),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    cover: normalizeCover(data.cover),
    published: data.published !== false,
    readingTime: readTime(content),
    wordCount: content.trim().split(/\s+/).filter(Boolean).length,
    content,
  };
}
function parsePostSummary(slug: string, raw: string): StoredPostSummary {
  const { data, content } = matter(raw);
  return {
    slug,
    title: String(data.title ?? slug),
    description: String(data.description ?? ""),
    date: normalizeDate(data.date),
    category: String(data.category ?? "General"),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    cover: normalizeCover(data.cover),
    published: data.published !== false,
    updated: data.updated ? normalizeDate(data.updated) : undefined,
    readingTime: readTime(content),
    wordCount: content.trim().split(/\s+/).filter(Boolean).length,
  };
}
async function loadPosts(includeDrafts = false): Promise<Post[]> {
  let files: string[];
  try {
    files = (await fs.readdir(contentDir)).filter((name) => /^[a-z0-9]+(?:-[a-z0-9]+)*\.mdx?$/.test(name));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  const posts = await Promise.all(
    files.map(async (file) =>
      parsePost(file.replace(/\.mdx?$/, ""), await fs.readFile(path.join(contentDir, file), "utf8")),
    ),
  );
  return posts.filter((post) => includeDrafts || post.published).sort(comparePosts);
}
async function loadPostSummaries(includeDrafts = false): Promise<StoredPostSummary[]> {
  let files: string[];
  try {
    files = (await fs.readdir(contentDir)).filter((name) => /^[a-z0-9]+(?:-[a-z0-9]+)*\.mdx?$/.test(name));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
  const posts = await Promise.all(
    files.map(async (file) =>
      parsePostSummary(file.replace(/\.mdx?$/, ""), await fs.readFile(path.join(contentDir, file), "utf8")),
    ),
  );
  return posts.filter((post) => includeDrafts || post.published).sort(comparePosts);
}
const getPublishedPostSummaries = unstable_cache(() => loadPostSummaries(false), ["posts", "summaries"], {
  revalidate: 60,
  tags: ["posts"],
});
const getAllPostSummaries = unstable_cache(() => loadPostSummaries(true), ["posts", "summaries", "all"], {
  revalidate: 60,
  tags: ["posts"],
});
const getSearchIndex = unstable_cache(
  async () => {
    const tokenIndex = Object.create(null) as Record<string, string[]>;
    const entries = (await loadPosts(false)).map((post) => {
      const searchText =
        `${post.title} ${post.description} ${post.content} ${post.tags.join(" ")}`.toLocaleLowerCase("vi");
      tokenizeSearch(searchText).forEach((token) => {
        (tokenIndex[token] ??= []).push(post.slug);
      });
      return { post, searchText };
    });
    return { entries, tokenIndex };
  },
  ["posts", "search-index"],
  { revalidate: 60, tags: ["posts"] },
);
export async function getPosts(includeDrafts = false): Promise<PostSummary[]> {
  return includeDrafts ? getAllPostSummaries() : getPublishedPostSummaries();
}
export async function searchPosts(query: string): Promise<PostSummary[]> {
  const normalizedQuery = query.trim().toLocaleLowerCase("vi");
  if (!normalizedQuery) return [];
  const { entries, tokenIndex } = await getSearchIndex();
  const tokens = tokenizeSearch(normalizedQuery);
  const hasTokenIndex = tokens.length > 0 && Boolean(tokenIndex[tokens[0]]);
  const candidateSlugs = hasTokenIndex
    ? tokenIndex[tokens[0]]!.filter((slug) => tokens.every((token) => tokenIndex[token]?.includes(slug)))
    : entries.map((entry) => entry.post.slug);
  const candidates = new Set(candidateSlugs);
  return entries
    .filter((entry) => candidates.has(entry.post.slug) && entry.searchText.includes(normalizedQuery))
    .map((entry) => toPostSummary(entry.post));
}
async function readPost(slug: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  for (const extension of ["md", "mdx"] as const) {
    try {
      return parsePost(slug, await fs.readFile(path.join(contentDir, `${slug}.${extension}`), "utf8"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  return null;
}
export async function getPost(slug: string) {
  const cachedPost = unstable_cache(() => readPost(slug), ["posts", "post", slug], {
    revalidate: 60,
    tags: ["posts"],
  });
  const post = await cachedPost();
  return post?.published ? post : null;
}
export function toPostSummary(post: Post): PostSummary {
  const summary = Object.fromEntries(
    Object.entries(post).filter(([key]) => key !== "content" && key !== "published"),
  );
  return summary as PostSummary;
}
