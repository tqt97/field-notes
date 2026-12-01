"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarDays, Clock3, Layers3, Search, X } from "lucide-react";
import { BLOG_CONFIG } from "@/lib/blog-config";
import type { PostSummary } from "@/lib/posts";

type PaginationItem = number | "ellipsis";

function paginationItems(page: number, pages: number): PaginationItem[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, index) => index + 1);
  if (page <= 4) return [1, 2, 3, 4, 5, "ellipsis", pages];
  if (page >= pages - 3) return [1, "ellipsis", pages - 4, pages - 3, pages - 2, pages - 1, pages];
  return [1, "ellipsis", page - 1, page, page + 1, "ellipsis", pages];
}

function TimelineDate({ value }: { value: string }) {
  return <time dateTime={value}>{value ? value.replaceAll("-", ".") : "----.--.--"}</time>;
}

function HighlightedText({ text, query }: { text: string; query: string }) {
  const term = query.trim();
  if (!term) return <>{text}</>;
  const pattern = new RegExp(`(${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig");
  return text
    .split(pattern)
    .map((part, index) =>
      part.toLocaleLowerCase("vi") === term.toLocaleLowerCase("vi") ? (
        <mark key={`${part}-${index}`}>{part}</mark>
      ) : (
        <span key={`${part}-${index}`}>{part}</span>
      ),
    );
}

export function PostExplorer({ posts }: { posts: PostSummary[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Tất cả");
  const [tag, setTag] = useState("");
  const [page, setPage] = useState(1);
  const [searchResults, setSearchResults] = useState<PostSummary[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchShortcut, setSearchShortcut] = useState("Ctrl K");
  const searchInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setSearchShortcut(/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K");
    const focusSearch = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialQuery = params.get("q");
    const initialCategory = params.get("category");
    const initialTag = params.get("tag");
    if (initialQuery) setQuery(initialQuery);
    if (initialCategory) setCategory(initialCategory);
    if (initialTag) setTag(initialTag);
  }, []);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (query) url.searchParams.set("q", query);
    else url.searchParams.delete("q");
    if (category !== "Tất cả") url.searchParams.set("category", category);
    else url.searchParams.delete("category");
    if (tag) url.searchParams.set("tag", tag);
    else url.searchParams.delete("tag");
    url.hash = "articles";
    window.history.replaceState(null, "", url);
  }, [category, query, tag]);
  useEffect(() => {
    if (!query.trim()) {
      setSearchResults(null);
      setSearching(false);
      return;
    }
    setSearchResults(null);
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(`/api/posts/search?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Search request failed");
        const result = (await response.json()) as { posts: PostSummary[] };
        setSearchResults(result.posts);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setSearchResults([]);
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 180);
    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [query]);
  const categories = ["Tất cả", ...new Set(posts.map((post) => post.category))];
  const tags = [...new Set(posts.flatMap((post) => post.tags))].sort();
  const filtered = useMemo(() => {
    const searchablePosts = query.trim() ? (searchResults ?? []) : posts;
    return searchablePosts.filter(
      (post) => (category === "Tất cả" || post.category === category) && (!tag || post.tags.includes(tag)),
    );
  }, [posts, query, searchResults, category, tag]);
  const pageSize = BLOG_CONFIG.listing.pageSize;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  function reset(update: () => void) {
    update();
    setPage(1);
  }

  return (
    <>
      <div className="explorer-controls">
        <label className="search-box">
          <Search size={17} />
          <input
            ref={searchInputRef}
            aria-label="Tìm bài viết"
            aria-keyshortcuts="Control+K Meta+K"
            value={query}
            onChange={(event) => reset(() => setQuery(event.target.value))}
            placeholder="Tìm bài viết, chủ đề..."
          />
          {query && (
            <button
              type="button"
              className="search-clear"
              aria-label="Xóa tìm kiếm"
              onClick={() => reset(() => setQuery(""))}
            >
              <X size={14} />
            </button>
          )}
          <kbd>{searchShortcut}</kbd>
        </label>
        <div className="filter-row">
          <label className="sr-only" htmlFor="category-filter">
            Lọc danh mục
          </label>
          <select
            id="category-filter"
            value={category}
            onChange={(event) => reset(() => setCategory(event.target.value))}
          >
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <label className="sr-only" htmlFor="tag-filter">
            Lọc thẻ
          </label>
          <select id="tag-filter" value={tag} onChange={(event) => reset(() => setTag(event.target.value))}>
            <option value="">Tất cả thẻ</option>
            {tags.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <span className="results-count" aria-live="polite">
            {searching ? "Đang tìm…" : `${filtered.length} bài viết`}
          </span>
        </div>
      </div>
      {visible.length ? (
        <div className="timeline" role="list">
          {visible.map((post, index) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              role="listitem"
              className={`timeline-entry ${index === 0 && page === 1 ? "timeline-entry-featured" : ""}`}
            >
              <span className="timeline-node" aria-hidden="true" />
              <div className="timeline-content">
                <div className="timeline-meta">
                  <span className="timeline-kind">
                    <Layers3 size={12} aria-hidden="true" />
                    <span>BÀI VIẾT / {post.category}</span>
                  </span>
                  <span className="timeline-date">
                    <CalendarDays size={12} aria-hidden="true" />
                    <TimelineDate value={post.date} />
                  </span>
                  <span className="meta-reading">
                    <Clock3 size={13} />
                    {post.readingTime} phút
                  </span>
                </div>
                <h3>
                  <HighlightedText text={post.title} query={query} />
                </h3>
                <p>
                  <HighlightedText text={post.description} query={query} />
                </p>
                <div className="timeline-footer">
                  <div className="tag-list">
                    {post.tags.slice(0, 3).map((item) => (
                      <span key={item}>#{item}</span>
                    ))}
                  </div>
                  <ArrowRight size={17} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Search size={24} />
          <h3>Chưa tìm thấy bài viết</h3>
          <p>Thử đổi từ khóa hoặc bộ lọc nhé.</p>
        </div>
      )}
      {pages > 1 && (
        <nav className="pagination" aria-label="Phân trang">
          {paginationItems(page, pages).map((item, index) =>
            item === "ellipsis" ? (
              <span key={`ellipsis-${index}`} className="pagination-ellipsis" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-current={page === item ? "page" : undefined}
                onClick={() => {
                  setPage(item);
                  document.getElementById("articles")?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                {item}
              </button>
            ),
          )}
        </nav>
      )}
    </>
  );
}
