"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, FileText, LogOut, Save } from "lucide-react";
type Fields = {
  title: string;
  slug: string;
  description: string;
  category: string;
  tags: string;
  date: string;
  content: string;
};
const initial: Fields = {
  title: "",
  slug: "",
  description: "",
  category: "Ghi chép",
  tags: "",
  date: new Date().toISOString().slice(0, 10),
  content: "## Bắt đầu viết\n\nNội dung bài viết của bạn...",
};
export function AdminEditor() {
  const router = useRouter();
  const [logged, setLogged] = useState(false);
  const [password, setPassword] = useState("");
  const [form, setForm] = useState(initial);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const html = useMemo(() => {
    const esc = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
    return form.content
      .split("\n")
      .map((line) => {
        if (line.startsWith("### ")) return `<h3>${esc(line.slice(4))}</h3>`;
        if (line.startsWith("## ")) return `<h2>${esc(line.slice(3))}</h2>`;
        if (line.startsWith("# ")) return `<h1>${esc(line.slice(2))}</h1>`;
        if (line.startsWith("- ")) return `<li>${esc(line.slice(2))}</li>`;
        if (line.trim() === "") return "";
        return `<p>${esc(line)}</p>`;
      })
      .join("");
  }, [form.content]);
  async function login(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    const r = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (r.ok) setLogged(true);
    else setMessage("Mật khẩu không đúng hoặc ADMIN_PASSWORD chưa được cấu hình.");
  }
  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setLogged(false);
  }
  function toSlug(value: string) {
    return value
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  }
  function update<K extends keyof Fields>(key: K, value: Fields[K]) {
    if (key === "slug") setSlugManuallyEdited(true);
    setForm((f) => ({
      ...f,
      [key]: value,
      ...(key === "title" && !slugManuallyEdited ? { slug: toSlug(value) } : {}),
    }));
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const r = await fetch("/api/admin/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const result = await r.json();
    setBusy(false);
    if (!r.ok) {
      setMessage(result.error ?? "Lưu thất bại.");
      return;
    }
    setMessage(
      `Đã lưu ${result.path}. ${result.destination === "github" ? "GitHub sẽ chạy build/deploy tự động." : "File đã được ghi vào thư mục local."}`,
    );
    setForm(initial);
    setSlugManuallyEdited(false);
    router.refresh();
  }
  if (!logged)
    return (
      <main className="grid min-h-screen place-items-center px-5">
        <form
          onSubmit={login}
          className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-8 shadow-sm"
        >
          <Link href="/" className="text-sm text-[var(--muted)]">
            ← Về blog
          </Link>
          <div className="mt-8 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--soft)] text-[var(--accent)]">
            <FileText />
          </div>
          <h1 className="mt-5 text-2xl font-semibold">Đăng nhập quản trị</h1>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            Nhập mật khẩu ADMIN_PASSWORD đã cấu hình trong môi trường triển khai.
          </p>
          <input
            autoFocus
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Mật khẩu quản trị"
            className="mt-6 w-full rounded-lg border border-[var(--line)] px-4 py-3 outline-none focus:border-[var(--accent)]"
          />
          <button className="mt-4 w-full rounded-lg bg-[var(--accent-strong)] px-4 py-3 font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent)]">
            Đăng nhập
          </button>
          {message && <p className="mt-4 text-sm text-red-700">{message}</p>}
        </form>
      </main>
    );
  return (
    <main className="min-h-screen">
      <header className="border-b border-[var(--line)] bg-[var(--surface)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div>
            <Link href="/" className="font-bold">
              fieldnotes<span className="text-[var(--accent-glow)]">.</span>
            </Link>
            <span className="ml-3 text-sm text-[var(--muted)]">/ Quản trị</span>
          </div>
          <button onClick={logout} className="flex items-center gap-2 text-sm text-[var(--muted)]">
            <LogOut size={16} /> Đăng xuất
          </button>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 py-8">
        <div className="mb-7 flex items-end justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
              CMS Markdown
            </p>
            <h1 className="mt-2 text-3xl font-semibold">Tạo bài viết</h1>
          </div>
          <button
            onClick={() => setPreview(!preview)}
            className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-sm"
          >
            <Eye size={16} />
            {preview ? "Soạn thảo" : "Xem trước"}
          </button>
        </div>
        <form onSubmit={save} className="grid gap-8 lg:grid-cols-[1fr_280px]">
          <section className="space-y-5">
            {preview ? (
              <div className="min-h-[600px] rounded-xl border border-[var(--line)] bg-[var(--surface)] p-7">
                <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
              </div>
            ) : (
              <>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium">Tiêu đề</span>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => update("title", e.target.value)}
                    className="w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-lg outline-none focus:border-[var(--accent)]"
                    placeholder="Tiêu đề bài viết"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-sm font-medium">Nội dung Markdown</span>
                  <textarea
                    required
                    rows={24}
                    value={form.content}
                    onChange={(e) => update("content", e.target.value)}
                    spellCheck={false}
                    className="w-full resize-y rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 font-mono text-sm leading-6 outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <p className="text-xs leading-5 text-[var(--muted)]">
                  Hỗ trợ Markdown: heading, link, ảnh, code block, danh sách, quote, bảng và task list (GFM).
                </p>
              </>
            )}
          </section>
          <aside className="space-y-4">
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
              <h2 className="font-semibold">Thông tin bài viết</h2>
              <label className="mt-4 block text-sm">
                Slug
                <input
                  required
                  value={form.slug}
                  onChange={(e) => update("slug", e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 font-mono text-sm outline-none focus:border-[var(--accent)]"
                />
              </label>
              <label className="mt-4 block text-sm">
                Mô tả SEO
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                  placeholder="Mô tả ngắn hiển thị trên Google"
                />
              </label>
              <label className="mt-4 block text-sm">
                Danh mục
                <input
                  value={form.category}
                  onChange={(e) => update("category", e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                />
              </label>
              <label className="mt-4 block text-sm">
                Tags, cách nhau bằng dấu phẩy
                <input
                  value={form.tags}
                  onChange={(e) => update("tags", e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                  placeholder="laravel, php"
                />
              </label>
              <label className="mt-4 block text-sm">
                Ngày đăng
                <input
                  type="date"
                  value={form.date}
                  onChange={(e) => update("date", e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                />
              </label>
              <button
                disabled={busy}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-strong)] px-4 py-3 font-medium text-[var(--accent-contrast)] disabled:opacity-60"
              >
                <Save size={16} />
                {busy ? "Đang lưu…" : "Lưu và đăng bài"}
              </button>
              {message && (
                <p className="mt-3 break-words text-xs leading-5 text-[var(--accent)]">{message}</p>
              )}
            </div>
            <div className="rounded-xl bg-[var(--soft)] p-4 text-xs leading-5 text-[var(--muted)]">
              <b>Chế độ lưu hiện tại</b>
              <br />
              Đặt <code>ARTICLE_STORAGE=local</code> để ghi file vào content/posts; đặt <code>github</code> để
              commit GitHub và tự deploy.
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}
