"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, List } from "lucide-react";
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
      className="fixed bottom-6 right-6 z-40 grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-[var(--accent-strong)] text-[var(--accent-contrast)] shadow-lg transition hover:bg-[var(--accent)]"
    >
      <ArrowUp size={18} />
    </button>
  ) : null;
}
export function TableOfContents({ items }: { items: { depth: number; text: string; id: string }[] }) {
  const [active, setActive] = useState("");
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const headings = [...document.querySelectorAll<HTMLElement>(".prose h2, .prose h3")].slice(
      0,
      items.length,
    );
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        const index = visible ? headings.indexOf(visible.target as HTMLElement) : -1;
        if (index >= 0) setActive(items[index].id);
      },
      { rootMargin: "-12% 0px -72% 0px" },
    );
    headings.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [items]);
  useEffect(() => {
    if (!active) return;
    listRef.current?.querySelector<HTMLElement>('[aria-current="location"]')?.scrollIntoView({
      block: "nearest", inline: "nearest", behavior: "smooth",
    });
  }, [active]);
  return (
    <div
      ref={rootRef}
      className={`toc-float${open ? " is-open" : ""}`}
      onPointerEnter={(event) => event.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(event) => event.pointerType === "mouse" && setOpen(false)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
    >
      <button
        type="button"
        className="toc-trigger"
        aria-label={open ? "Đóng mục lục" : "Mở mục lục"}
        aria-expanded={open}
        aria-controls="article-toc-panel"
        onClick={() => setOpen((value) => !value)}
      >
        <List size={17} aria-hidden="true" />
      </button>
      <nav id="article-toc-panel" aria-label="Mục lục bài viết" className="toc-card">
        <p className="toc-title">Trong bài viết</p>
        <ul ref={listRef} className="toc-list">
          {items.map((item, index) => (
            <li key={item.id} className={item.depth === 3 ? "toc-sub" : ""}>
              <a
                aria-current={active === item.id ? "location" : undefined}
                className={active === item.id ? "toc-link active" : "toc-link"}
                href={`#${item.id}`}
                onClick={(event) => {
                  event.preventDefault();
                  const heading = document.querySelectorAll<HTMLElement>(".prose h2, .prose h3")[index];
                  if (heading) {
                    history.replaceState(null, "", `#${heading.id}`);
                    heading.scrollIntoView({ behavior: "smooth", block: "start" });
                  }
                  setActive(item.id);
                  setOpen(false);
                }}
              >
                <span className="toc-marker" />
                {item.text}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
