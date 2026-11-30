import type { MetadataRoute } from "next";
import { getPosts, isValidPostDate } from "@/lib/posts";
import { getSiteUrl } from "@/lib/constants";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const posts = (await getPosts()).filter((post) => isValidPostDate(post.date));
  return [
    { url: base, changeFrequency: "weekly", priority: 1 },
    ...posts.map((post) => ({
      url: `${base}/blog/${post.slug}`,
      ...(isValidPostDate(post.updated) || isValidPostDate(post.date)
        ? { lastModified: new Date(isValidPostDate(post.updated) ? post.updated : post.date) }
        : {}),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
