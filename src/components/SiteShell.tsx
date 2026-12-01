import Link from "next/link";
import { ArrowUpRight, Rss } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

export function SiteHeader({ variant = "default" }: { variant?: "default" | "article" | "admin" }) {
  if (variant === "article") {
    return (
      <header className="article-head">
        <SiteBrand />
        <div className="flex items-center gap-4">
          <Link href="/" className="back-link">
            ← Tất cả bài viết
          </Link>
          <ThemeToggle />
        </div>
      </header>
    );
  }
  if (variant === "admin") {
    return (
      <header className="site-header">
        <div className="header-inner">
          <SiteBrand />
          <nav className="main-nav" aria-label="Điều hướng quản trị">
            <Link href="/#articles">Bài viết</Link>
            <Link href="/" className="nav-admin">
              Về blog <ArrowUpRight size={14} />
            </Link>
          </nav>
          <ThemeToggle />
        </div>
      </header>
    );
  }
  return (
    <header className="site-header">
      <div className="header-inner">
        <SiteBrand />
        <nav className="main-nav" aria-label="Điều hướng chính">
          <Link href="/#articles">Bài viết</Link>
          <Link href="/feed.xml">
            <Rss size={15} /> RSS
          </Link>
          <Link href="/admin" className="nav-admin">
            Viết bài <ArrowUpRight size={14} />
          </Link>
        </nav>
        <ThemeToggle />
      </div>
    </header>
  );
}

function SiteBrand() {
  return (
    <Link href="/" className="brand" aria-label="Fieldnotes - Trang chủ">
      <span className="brand-mark">f</span>
      <span>
        fieldnotes<span className="brand-dot">.</span>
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
          Ghi chép để kiến thức
          <br />
          không trôi qua.
        </p>
        <div className="footer-links">
          <Link href="/#articles">Bài viết</Link>
          <Link href="/feed.xml">RSS Feed</Link>
          <Link href="/admin">Quản trị</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Fieldnotes. Viết bằng Markdown.</span>
        <span>
          Made for curious minds <span className="footer-star">✳</span>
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
