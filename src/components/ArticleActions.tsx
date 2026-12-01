"use client";
import { useEffect, useState } from "react";
import { Bookmark, Check, Link2, Share2 } from "lucide-react";

const BOOKMARKS_KEY = "fieldnotes:bookmarks";
const HISTORY_KEY = "fieldnotes:history";

function readSlugs(key: string) {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export function ArticleActions({ slug, title }: { slug: string; title: string }) {
  const [bookmarked, setBookmarked] = useState(false);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const bookmarks = readSlugs(BOOKMARKS_KEY);
    setBookmarked(bookmarks.includes(slug));
    const history = [slug, ...readSlugs(HISTORY_KEY).filter((item) => item !== slug)].slice(0, 20);
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }, [slug]);

  function toggleBookmark() {
    const current = readSlugs(BOOKMARKS_KEY);
    const next = current.includes(slug) ? current.filter((item) => item !== slug) : [slug, ...current];
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(next.slice(0, 100)));
    setBookmarked(next.includes(slug));
  }

  async function copyLink() {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(window.location.href);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = window.location.href;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.append(textarea);
        textarea.select();
        if (!document.execCommand("copy")) throw new Error("copy_failed");
        textarea.remove();
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  async function share() {
    if (navigator.share) {
      await navigator.share({ title, url: window.location.href }).catch(() => undefined);
      return;
    }
    await copyLink();
  }

  return (
    <div className="article-actions" aria-label="Công cụ bài viết">
      <button
        type="button"
        onClick={() => void share()}
        title="Chia sẻ bài viết"
        aria-label="Chia sẻ bài viết"
      >
        <Share2 size={15} /> <span className="utility-label">Chia sẻ</span>
      </button>
      <button
        type="button"
        onClick={() => void copyLink()}
        title="Sao chép liên kết"
        aria-label="Sao chép liên kết"
      >
        {copied ? <Check size={15} /> : <Link2 size={15} />}{" "}
        <span className="utility-label">{copied ? "Đã sao chép" : "Sao chép link"}</span>
      </button>
      <button
        type="button"
        onClick={toggleBookmark}
        aria-pressed={bookmarked}
        title={bookmarked ? "Bỏ lưu bài viết" : "Lưu bài viết"}
        aria-label={bookmarked ? "Bỏ lưu bài viết" : "Lưu bài viết"}
      >
        <Bookmark size={15} fill={bookmarked ? "currentColor" : "none"} />{" "}
        <span className="utility-label">{bookmarked ? "Đã lưu" : "Lưu bài"}</span>
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {copied ? "Đã sao chép liên kết" : bookmarked ? "Đã lưu bài viết" : ""}
      </span>
    </div>
  );
}
