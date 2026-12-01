import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import "../../article.css";
import type { Metadata } from "next";
import { getPost, getPosts, isValidPostDate } from "@/lib/posts";
import { DEFAULT_COVER, coversEnabled, getSiteUrl, socialImagesEnabled } from "@/lib/constants";
import { renderMarkdown } from "@/lib/markdown";
import { ReadingPreferences, ReadingProgress, ScrollToTop, TableOfContents } from "@/components/ReadingTools";
import { CodeCopyButton } from "@/components/CodeCopyButton";
import { ArticleActions } from "@/components/ArticleActions";
import { SiteFooter, SiteHeader } from "@/components/SiteShell";
export const revalidate = 60;
export async function generateStaticParams() {
  return (await getPosts()).map((p) => ({ slug: p.slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPost(slug);
  if (!p) return {};
  const socialImage = `/blog/${p.slug}/opengraph-image`;
  return {
    title: p.title,
    description: p.description,
    authors: [{ name: "tqt97.blog" }],
    alternates: { canonical: `/blog/${p.slug}` },
    openGraph: {
      type: "article",
      title: p.title,
      description: p.description,
      ...(isValidPostDate(p.date) ? { publishedTime: p.date } : {}),
      ...(isValidPostDate(p.updated)
        ? { modifiedTime: p.updated }
        : isValidPostDate(p.date)
          ? { modifiedTime: p.date }
          : {}),
      tags: p.tags,
      ...(socialImagesEnabled() ? { images: [socialImage, p.cover ?? DEFAULT_COVER] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: p.title,
      description: p.description,
      ...(socialImagesEnabled() ? { images: [socialImage, p.cover ?? DEFAULT_COVER] } : {}),
    },
  };
}
function DateLabel({ value }: { value: string }) {
  const date = new Date(`${value}T12:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return <time dateTime={value}>Ngày chưa xác định</time>;
  return (
    <time dateTime={value}>
      {new Intl.DateTimeFormat("vi-VN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Ho_Chi_Minh",
      }).format(date)}
    </time>
  );
}
export default async function Article({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const all = await getPosts();
  const post = await getPost(slug);
  if (!post) notFound();
  const { html, toc } = await renderMarkdown(post.content);
  const sameCategory = all.filter((p) => p.category === post.category);
  const idx = sameCategory.findIndex((p) => p.slug === slug);
  const prev = sameCategory[idx + 1];
  const next = sameCategory[idx - 1];
  const related = all
    .filter((p) => p.slug !== slug)
    .map((p) => ({
      post: p,
      score:
        (p.category === post.category ? 5 : 0) + p.tags.filter((tag) => post.tags.includes(tag)).length * 2,
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || b.post.date.localeCompare(a.post.date))
    .slice(0, 3)
    .map((item) => item.post);
  const site = getSiteUrl();
  const cover = post.cover ?? DEFAULT_COVER;
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    ...(isValidPostDate(post.date) ? { datePublished: post.date } : {}),
    ...(isValidPostDate(post.updated)
      ? { dateModified: post.updated }
      : isValidPostDate(post.date)
        ? { dateModified: post.date }
        : {}),
    wordCount: post.wordCount,
    author: { "@type": "Organization", name: "tqt97.blog" },
    mainEntityOfPage: `${site}/blog/${post.slug}`,
    ...(socialImagesEnabled() ? { image: [`${site}/blog/${post.slug}/opengraph-image`, cover] } : {}),
  })
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
  return (
    <main className="article-page">
      <ReadingProgress />
      <SiteHeader variant="article" />
      <div className="article-wrap">
        <header className="article-header">
          <div className="article-meta">
            <span className="article-category">{post.category}</span>
            <span className="article-meta-group">
              <DateLabel value={post.date} />
              <span className="article-meta-separator" aria-hidden="true">
                ·
              </span>
              <span>{post.readingTime} phút đọc</span>
              <span className="article-meta-separator" aria-hidden="true">
                ·
              </span>
              <span>{post.wordCount.toLocaleString("vi-VN")} từ</span>
            </span>
          </div>
          <h1>{post.title}</h1>
          <p className="article-description">{post.description}</p>
          {coversEnabled() && (
            <Image
              src={cover}
              alt={post.title}
              className="article-cover"
              width={1774}
              height={887}
              priority
            />
          )}
          <div className="article-tags">
            {post.tags.map((tag) => (
              <Link key={tag} href={`/?tag=${encodeURIComponent(tag)}#articles`}>
                #{tag}
              </Link>
            ))}
          </div>
        </header>
        <div className="article-utility-bar">
          <ReadingPreferences />
          <ArticleActions slug={post.slug} title={post.title} />
        </div>
        {toc.length > 0 && <TableOfContents items={toc} />}
        <div className="article-layout">
          <article className="prose" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
        <CodeCopyButton />
        <nav className="related-nav" aria-label="Điều hướng bài viết">
          {prev ? (
            <Link href={`/blog/${prev.slug}`}>
              <small>← BÀI TRƯỚC · {prev.category.toUpperCase()}</small>
              <span>{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/blog/${next.slug}`}>
              <small>BÀI TIẾP THEO · {next.category.toUpperCase()} →</small>
              <span>{next.title}</span>
            </Link>
          ) : (
            <span />
          )}
        </nav>
        {related.length > 0 && (
          <section className="related-section">
            <p className="related-kicker">ĐỌC TIẾP</p>
            <h2>Có thể bạn cũng thích</h2>
            <div className="related-grid">
              {related.map((p) => (
                <Link href={`/blog/${p.slug}`} key={p.slug}>
                  <small>
                    {p.category} · {p.readingTime} phút
                  </small>
                  <h3>{p.title}</h3>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
      <SiteFooter />
      <ScrollToTop />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd,
        }}
      />
    </main>
  );
}
