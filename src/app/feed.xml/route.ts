import { getPosts, isValidPostDate } from "@/lib/posts";
import { getSiteUrl } from "@/lib/constants";
export async function GET() {
  const site = getSiteUrl();
  const posts = (await getPosts()).filter((post) => isValidPostDate(post.date));
  const esc = (s: string) =>
    s
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&apos;");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>tqt97.blog</title><link>${site}</link><description>Những chi tiết đáng giữ lại khi xây phần mềm.</description><language>vi-VN</language><lastBuildDate>${new Date().toUTCString()}</lastBuildDate>${posts.map((p) => `<item><title>${esc(p.title)}</title><link>${site}/blog/${p.slug}</link><guid>${site}/blog/${p.slug}</guid><description>${esc(p.description)}</description><pubDate>${new Date(`${p.date}T00:00:00+07:00`).toUTCString()}</pubDate><category>${esc(p.category)}</category></item>`).join("")}</channel></rss>`;
  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
