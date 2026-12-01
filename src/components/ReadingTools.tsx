"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, List, Maximize2, Minus, Plus } from "lucide-react";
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
      type="button"
      aria-label="Lên đầu trang"
      title="Lên đầu trang"
      onClick={() => scrollTo({ top: 0, behavior: "smooth" })}
      className="top-button"
    >
      <ArrowUp size={18} />
    </button>
  ) : null;
}

export function ReadingPreferences() {
  const [scale, setScale] = useState<"normal" | "large">("normal");
  const [focus, setFocus] = useState(false);

  useEffect(() => {
    const savedScale = localStorage.getItem("fieldnotes:reading-scale");
    const savedFocus = localStorage.getItem("fieldnotes:reading-focus") === "true";
    if (savedScale === "large") setScale("large");
    setFocus(savedFocus);
    document.documentElement.classList.toggle("reading-large", savedScale === "large");
    document.documentElement.classList.toggle("reading-focus", savedFocus);
  }, []);

  function updateScale(value: "normal" | "large") {
    setScale(value);
    localStorage.setItem("fieldnotes:reading-scale", value);
    document.documentElement.classList.toggle("reading-large", value === "large");
  }

  function updateFocus() {
    setFocus((value) => {
      const next = !value;
      localStorage.setItem("fieldnotes:reading-focus", String(next));
      document.documentElement.classList.toggle("reading-focus", next);
      return next;
    });
  }

  return (
    <div className="reading-preferences" aria-label="Tùy chỉnh cách đọc">
      <button
        type="button"
        onClick={() => updateScale("normal")}
        aria-label="Cỡ chữ mặc định"
        aria-pressed={scale === "normal"}
      >
        <Minus size={13} /> <span className="utility-label">A</span>
      </button>
      <button
        type="button"
        onClick={() => updateScale("large")}
        aria-label="Tăng cỡ chữ"
        aria-pressed={scale === "large"}
      >
        <Plus size={13} /> <span className="utility-label">A</span>
      </button>
      <button
        type="button"
        onClick={updateFocus}
        aria-pressed={focus}
        aria-label={focus ? "Tắt chế độ tập trung" : "Bật chế độ tập trung"}
      >
        <Maximize2 size={13} />{" "}
        <span className="utility-label">{focus ? "Thoát tập trung" : "Tập trung"}</span>
      </button>
    </div>
  );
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
      block: "nearest",
      inline: "nearest",
      behavior: "smooth",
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
