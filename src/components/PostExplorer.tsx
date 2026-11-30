"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Clock3, Search } from "lucide-react";
import type { PostSummary } from "@/lib/posts";
import { DEFAULT_COVER } from "@/lib/constants";

const PAGE_SIZE = 6;

function DateLabel({ value }: { value: string }) {
  const date = new Date(`${value}T12:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return <time dateTime={value}>Ngày chưa xác định</time>;
  return (
    <time dateTime={value}>
      {new Intl.DateTimeFormat("vi-VN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Ho_Chi_Minh",
      }).format(date)}
    </time>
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
    const initialTag = new URLSearchParams(window.location.search).get("tag");
    if (initialTag) setTag(initialTag);
  }, []);
  useEffect(() => {
    if (!query.trim()) {
      setSearchResults(null);
      setSearching(false);
      return;
    }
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
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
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
            Lọc tag
          </label>
          <select id="tag-filter" value={tag} onChange={(event) => reset(() => setTag(event.target.value))}>
            <option value="">Tất cả tag</option>
            {tags.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <span className="results-count">{searching ? "Đang tìm…" : `${filtered.length} bài viết`}</span>
        </div>
      </div>
      {visible.length ? (
        <div className="post-grid">
          {visible.map((post, index) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className={`post-card ${index === 0 && page === 1 ? "post-card-featured" : ""}`}
            >
              <div className="post-cover">
                <Image
                  src={post.cover ?? DEFAULT_COVER}
                  alt=""
                  fill
                  priority={index < 2}
                  sizes="(max-width: 650px) 100vw, (max-width: 850px) 50vw, 33vw"
                />
                <span className="cover-category">{post.category}</span>
              </div>
              <div className="post-card-body">
                <div className="post-meta">
                  <DateLabel value={post.date} />
                  <span>·</span>
                  <span className="meta-reading">
                    <Clock3 size={13} />
                    {post.readingTime} phút
                  </span>
                </div>
                <h3>{post.title}</h3>
                <p>{post.description}</p>
                <div className="post-card-bottom">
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
          {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
            <button
              key={number}
              aria-current={page === number ? "page" : undefined}
              onClick={() => {
                setPage(number);
                document.getElementById("articles")?.scrollIntoView({ behavior: "smooth" });
              }}
            >
              {number}
            </button>
          ))}
        </nav>
      )}
    </>
  );
}
