"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, Rss, X } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export function SiteHeader({ variant = "default" }: { variant?: "default" | "article" | "admin" }) {
  if (variant === "article") {
    return <ArticleHeader />;
  }
  if (variant === "admin") {
    return <StandardHeader admin />;
  }
  return <StandardHeader />;
}

function ArticleHeader() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header className={`article-head${scrolled ? " is-compact" : ""}`}>
      <SiteBrand />
      <div className="flex items-center gap-4">
        <Link href="/" className="back-link">
          ← tqt97.blog
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
}

function StandardHeader({ admin = false }: { admin?: boolean }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    if (!mobileOpen) return;
    const close = (event: KeyboardEvent) => event.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [mobileOpen]);

  return (
    <header className={`site-header${mobileOpen ? " is-menu-open" : ""}`}>
      <div className="header-inner">
        <SiteBrand />
        <nav className="main-nav" aria-label={admin ? "Điều hướng quản trị" : "Điều hướng chính"}>
          <Link href="/#articles">Bài viết</Link>
          {admin ? (
            <Link href="/" className="nav-admin">
              Về blog <ArrowUpRight size={14} />
            </Link>
          ) : (
            <>
              <Link href="/feed.xml">
                <Rss size={15} /> Bản tin
              </Link>
              <Link href="/admin" className="nav-admin">
                Viết bài <ArrowUpRight size={14} />
              </Link>
            </>
          )}
        </nav>
        <ThemeToggle />
        <button
          type="button"
          className="icon-button mobile-menu-trigger"
          aria-label={mobileOpen ? "Đóng điều hướng" : "Mở điều hướng"}
          aria-expanded={mobileOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMobileOpen((value) => !value)}
        >
          {mobileOpen ? <X size={17} /> : <Menu size={17} />}
        </button>
      </div>
      <nav id="mobile-navigation" className="mobile-nav" aria-label="Điều hướng trên điện thoại">
        <Link href="/#articles" onClick={() => setMobileOpen(false)}>
          Bài viết <ArrowUpRight size={15} />
        </Link>
        {!admin && (
          <Link href="/feed.xml" onClick={() => setMobileOpen(false)}>
            Bản tin RSS <Rss size={15} />
          </Link>
        )}
        <Link href={admin ? "/" : "/admin"} onClick={() => setMobileOpen(false)}>
          {admin ? "Về blog" : "Viết bài"} <ArrowUpRight size={15} />
        </Link>
      </nav>
    </header>
  );
}

function SiteBrand() {
  return (
    <Link href="/" className="brand" aria-label="tqt97.blog - Trang chủ">
      <span className="brand-mark">t</span>
      <span>
        tqt97<span className="brand-dot">.blog</span>
      </span>
    </Link>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <SiteBrand />
        <p>
          Những chi tiết đáng giữ lại
          <br />
          khi xây phần mềm.
        </p>
        <div className="footer-links">
          <Link href="/#articles">Bài viết</Link>
          <Link href="/feed.xml">Bản tin RSS</Link>
          <Link href="/admin">Quản trị</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} tqt97.blog · Viết bằng Markdown.</span>
        <span>
          Phần mềm, hệ thống và những chi tiết đáng giữ lại. <span className="footer-star">✳</span>
        </span>
      </div>
    </footer>
  );
}

export function SiteShell({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="site-shell">
      <SiteHeader />
      {children}
      <SiteFooter />
    </main>
  );
}
