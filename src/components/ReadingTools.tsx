"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
export function ReadingProgress() {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      setValue(max > 0 ? Math.min(100, (scrollY / max) * 100) : 0);
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => {
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, []);
  return (
    <div
      role="progressbar"
      aria-label="Tiến độ đọc bài"
      aria-valuenow={Math.round(value)}
      className="reading-progress"
      style={{ width: `${value}%` }}
    />
  );
}
export function ScrollToTop() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const update = () => setShow(scrollY > 500);
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);
  return show ? (
    <button
      aria-label="Lên đầu trang"
      onClick={() => scrollTo({ top: 0, behavior: "smooth" })}
      className="fixed bottom-6 right-6 z-40 grid h-11 w-11 place-items-center rounded-full bg-[var(--accent-strong)] text-[var(--accent-contrast)] shadow-lg transition hover:bg-[var(--accent)]"
    >
      <ArrowUp size={18} />
    </button>
  ) : null;
}
export function TableOfContents({ items }: { items: { depth: number; text: string; id: string }[] }) {
  const [active, setActive] = useState("");
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-12% 0px -72% 0px" },
    );
    items.forEach((item) => {
      const el = document.getElementById(item.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [items]);
  useEffect(() => {
    if (!active) return;
    listRef.current?.querySelector<HTMLElement>(`a[href="#${CSS.escape(active)}"]`)?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: "smooth",
    });
  }, [active]);
  return (
    <nav aria-label="Mục lục" className="toc-card">
      <p className="toc-title">Trong bài viết</p>
      <ul ref={listRef} className="toc-list">
        {items.map((i) => (
          <li key={i.id} className={i.depth === 3 ? "toc-sub" : ""}>
            <a
              aria-current={active === i.id ? "location" : undefined}
              className={active === i.id ? "toc-link active" : "toc-link"}
              href={`#${i.id}`}
              onClick={() => setActive(i.id)}
            >
              <span className="toc-marker" />
              {i.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
