"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bold,
  Code,
  Eye,
  FileText,
  Heading2,
  Image,
  Italic,
  Link2,
  List,
  ListOrdered,
  LogOut,
  Minus,
  Pencil,
  Plus,
  Quote,
  Save,
  Search,
  Strikethrough,
  Table2,
  Trash2,
} from "lucide-react";

function todayInVietnam() {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Ho_Chi_Minh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

type Fields = {
  title: string;
  slug: string;
  description: string;
  category: string;
  tags: string;
  date: string;
  content: string;
  cover: string;
  updated: string;
  published: boolean;
  revision?: string;
};
const DRAFT_KEY = "fieldnotes:admin-draft";
type PostRow = { slug: string; title: string; date: string; category: string; published: boolean };
type Revision = { filename: string; createdAt: string };
type Tool = {
  label: string;
  icon: typeof Bold;
  before?: string;
  after?: string;
  sample?: string;
  linePrefix?: string;
  insert?: string;
};

const emptyForm = (): Fields => ({
  title: "",
  slug: "",
  description: "",
  category: "Ghi chép",
  tags: "",
  date: todayInVietnam(),
  content: "## Bắt đầu viết\n\nNội dung bài viết của bạn...",
  cover: "",
  updated: "",
  published: true,
});
const toolbar: Tool[] = [
  { label: "Tiêu đề", icon: Heading2, linePrefix: "## ", sample: "Tiêu đề" },
  { label: "In đậm", icon: Bold, before: "**", after: "**", sample: "văn bản" },
  { label: "In nghiêng", icon: Italic, before: "*", after: "*", sample: "văn bản" },
  { label: "Gạch ngang", icon: Strikethrough, before: "~~", after: "~~", sample: "văn bản" },
  { label: "Liên kết", icon: Link2, before: "[", after: "](https://)", sample: "văn bản" },
  { label: "Ảnh", icon: Image, before: "![", after: "](https://)", sample: "mô tả ảnh" },
  { label: "Code nội dòng", icon: Code, before: "`", after: "`", sample: "code" },
  { label: "Trích dẫn", icon: Quote, linePrefix: "> ", sample: "Nội dung trích dẫn" },
  { label: "Danh sách", icon: List, linePrefix: "- ", sample: "Mục danh sách" },
  { label: "Danh sách số", icon: ListOrdered, linePrefix: "1. ", sample: "Mục đầu tiên" },
  { label: "Code block", icon: Code, before: "```\n", after: "\n```", sample: "code" },
  {
    label: "Bảng",
    icon: Table2,
    insert: "| Cột 1 | Cột 2 |\n| --- | --- |\n| Nội dung | Nội dung |",
  },
  { label: "Đường kẻ", icon: Minus, insert: "\n---\n" },
];

export function AdminEditor() {
  const [logged, setLogged] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [password, setPassword] = useState("");
  const [form, setForm] = useState<Fields>(emptyForm);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [posts, setPosts] = useState<PostRow[]>([]);
  const [filter, setFilter] = useState("");
  const [adminPage, setAdminPage] = useState(1);
  const [adminPages, setAdminPages] = useState(1);
  const [adminTotal, setAdminTotal] = useState(0);
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [preview, setPreview] = useState(false);
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [message, setMessage] = useState("");
  const [draftStatus, setDraftStatus] = useState<"idle" | "saving" | "saved">("idle");
  const restoredDraft = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const loadPosts = useCallback(async (silentUnauthorized = false, page = 1, query = "") => {
    setLoadingPosts(true);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: "20" });
      if (query.trim()) params.set("q", query.trim());
      const response = await fetch(`/api/admin/posts?${params}`, { cache: "no-store" });
      const result = await response.json();
      if (response.status === 401 && silentUnauthorized) return false;
      if (!response.ok) throw new Error(result.error ?? "Không thể tải danh sách bài viết.");
      setPosts(result.posts);
      setAdminPage(result.pagination?.page ?? page);
      setAdminPages(result.pagination?.pages ?? 1);
      setAdminTotal(result.pagination?.total ?? result.posts.length);
      return true;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thể tải danh sách bài viết.");
      return false;
    } finally {
      setLoadingPosts(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void loadPosts(true).then((authenticated) => {
      if (active && authenticated) setLogged(true);
      if (active) setCheckingSession(false);
    });
    return () => {
      active = false;
    };
  }, [loadPosts]);

  useEffect(() => {
    if (!logged || restoredDraft.current) return;
    restoredDraft.current = true;
    try {
      const draft = localStorage.getItem(DRAFT_KEY);
      if (draft && !activeSlug) {
        setForm(JSON.parse(draft) as Fields);
        setMessage("Đã khôi phục bản nháp cục bộ.");
      }
    } catch {
      localStorage.removeItem(DRAFT_KEY);
    }
  }, [activeSlug, logged]);

  useEffect(() => {
    if (!logged || activeSlug) {
      setDraftStatus("idle");
      return;
    }
    setDraftStatus("saving");
    const timeout = window.setTimeout(() => {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(form));
      setDraftStatus("saved");
    }, 350);
    return () => window.clearTimeout(timeout);
  }, [activeSlug, form, logged]);

  useEffect(() => {
    if (!logged) return;
    const timeout = window.setTimeout(() => void loadPosts(false, adminPage, filter), 180);
    return () => window.clearTimeout(timeout);
  }, [adminPage, filter, loadPosts, logged]);

  useEffect(() => {
    if (!preview) return;
    const controller = new AbortController();
    let active = true;
    const timeout = window.setTimeout(async () => {
      setPreviewLoading(true);
      try {
        const response = await fetch("/api/admin/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: form.content }),
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Không thể tạo bản xem trước.");
        if (active) setPreviewHtml(result.html);
      } catch (error) {
        if (active && !(error instanceof DOMException && error.name === "AbortError"))
          setMessage(error instanceof Error ? error.message : "Không thể tạo bản xem trước.");
      } finally {
        if (active) setPreviewLoading(false);
      }
    }, 180);
    return () => {
      active = false;
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [preview, form.content]);

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setMessage("");
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (response.ok) {
      setPassword("");
      setLogged(true);
      void loadPosts(false, 1, "");
    } else setMessage("Mật khẩu không đúng hoặc ADMIN_PASSWORD chưa được cấu hình.");
  }

  async function logout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setLogged(false);
    setPassword("");
    setPosts([]);
    setActiveSlug(null);
    setForm(emptyForm());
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
    setForm((current) => ({
      ...current,
      [key]: value,
      ...(key === "title" && !slugManuallyEdited && !activeSlug ? { slug: toSlug(String(value)) } : {}),
    }));
  }

  function insertMarkdown(tool: Tool) {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = form.content.slice(start, end);
    let replacement: string;
    let selectionStart: number;
    let selectionEnd: number;

    if (tool.insert !== undefined) {
      replacement = tool.insert;
      selectionStart = start;
      selectionEnd = start + replacement.length;
    } else if (tool.linePrefix) {
      const value = selected || tool.sample || "";
      replacement = value
        .split("\n")
        .map((line) => `${tool.linePrefix}${line}`)
        .join("\n");
      selectionStart = start;
      selectionEnd = start + replacement.length;
    } else {
      const value = selected || tool.sample || "";
      const before = tool.before ?? "";
      const after = tool.after ?? "";
      replacement = `${before}${value}${after}`;
      selectionStart = start + before.length;
      selectionEnd = selectionStart + value.length;
    }

    setForm((current) => ({
      ...current,
      content: `${current.content.slice(0, start)}${replacement}${current.content.slice(end)}`,
    }));
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(selectionStart, selectionEnd);
    });
  }

  function startNewArticle() {
    setActiveSlug(null);
    setForm(emptyForm());
    setSlugManuallyEdited(false);
    setPreview(false);
    setMessage("");
  }

  async function editArticle(slug: string) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/posts/${encodeURIComponent(slug)}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Không thể mở bài viết.");
      setForm(result.article);
      setActiveSlug(slug);
      const revisionsResponse = await fetch(`/api/admin/posts/${encodeURIComponent(slug)}/revisions`);
      const revisionsResult = await revisionsResponse.json();
      setRevisions(revisionsResponse.ok ? revisionsResult.revisions : []);
      setSlugManuallyEdited(true);
      setPreview(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thể mở bài viết.");
    } finally {
      setBusy(false);
    }
  }

  async function restoreRevision(revision: Revision) {
    if (!activeSlug || !window.confirm("Khôi phục revision này? Nội dung hiện tại sẽ được lưu lại trước."))
      return;
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/posts/${encodeURIComponent(activeSlug)}/revisions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: revision.filename, revision: form.revision }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Không thể khôi phục revision.");
      await editArticle(activeSlug);
      setMessage("Đã khôi phục revision.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thể khôi phục revision.");
    } finally {
      setBusy(false);
    }
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const endpoint = activeSlug ? `/api/admin/posts/${encodeURIComponent(activeSlug)}` : "/api/admin/posts";
    try {
      const response = await fetch(endpoint, {
        method: activeSlug ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Không thể lưu bài viết.");
      const slug = result.slug ?? activeSlug ?? form.slug;
      setActiveSlug(slug);
      setForm((current) => ({ ...current, slug }));
      localStorage.removeItem(DRAFT_KEY);
      setSlugManuallyEdited(true);
      setMessage(`${activeSlug ? "Đã cập nhật" : "Đã tạo"} bài viết “${form.title}”.`);
      await loadPosts(false, adminPage, filter);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thể lưu bài viết.");
    } finally {
      setBusy(false);
    }
  }

  async function removeArticle(slug: string) {
    const post = posts.find((item) => item.slug === slug);
    if (!window.confirm(`Xóa bài “${post?.title ?? slug}”? Thao tác này không thể hoàn tác.`)) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/admin/posts/${encodeURIComponent(slug)}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Không thể xóa bài viết.");
      setPosts((current) => current.filter((item) => item.slug !== slug));
      if (activeSlug === slug) startNewArticle();
      setMessage(`Đã xóa bài viết “${post?.title ?? slug}”.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Không thể xóa bài viết.");
    } finally {
      setBusy(false);
    }
  }

  if (checkingSession)
    return (
      <main className="grid min-h-screen place-items-center px-5">
        <p className="text-sm text-[var(--muted)]">Đang kiểm tra phiên quản trị…</p>
      </main>
    );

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
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Mật khẩu quản trị"
            className="mt-6 w-full rounded-lg border border-[var(--line)] px-4 py-3 outline-none focus:border-[var(--accent)]"
          />
          <button className="mt-4 w-full rounded-lg bg-[var(--accent-strong)] px-4 py-3 font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent)]">
            Đăng nhập
          </button>
          {message && <p className="admin-error mt-4 text-sm">{message}</p>}
        </form>
      </main>
    );

  const filteredPosts = posts.filter((post) =>
    `${post.title} ${post.slug} ${post.category}`
      .toLocaleLowerCase("vi")
      .includes(filter.toLocaleLowerCase("vi")),
  );

  return (
    <main className="min-h-screen">
      <div className="mx-auto max-w-[1500px] px-5 py-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
              Trình soạn thảo Markdown
            </p>
            <h1 className="mt-2 text-3xl font-semibold">{activeSlug ? "Chỉnh sửa bài viết" : "Bài viết"}</h1>
            {!activeSlug && draftStatus !== "idle" && (
              <p className={`draft-status mt-2 ${draftStatus === "saved" ? "is-saved" : "is-saving"}`}>
                <span aria-hidden="true">●</span>
                {draftStatus === "saved" ? "Bản nháp đã lưu trên thiết bị" : "Đang lưu bản nháp…"}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={logout}
              className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-sm text-[var(--muted)] hover:text-[var(--ink)]"
            >
              <LogOut size={16} /> Đăng xuất
            </button>
            <button
              type="button"
              onClick={() => setPreview((current) => !current)}
              className="flex items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-2.5 text-sm"
            >
              <Eye size={16} /> {preview ? "Soạn thảo" : "Xem trước"}
            </button>
            <button
              type="button"
              onClick={startNewArticle}
              disabled={busy}
              className="flex items-center gap-2 rounded-lg bg-[var(--accent-strong)] px-4 py-2.5 text-sm font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent)]"
            >
              <Plus size={16} /> Bài viết mới
            </button>
          </div>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[250px_minmax(0,1fr)] 2xl:grid-cols-[270px_minmax(0,1fr)_290px]">
          <section className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)]">
            <div className="border-b border-[var(--line)] p-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Danh sách bài viết</h2>
                <span className="rounded-full bg-[var(--soft)] px-2 py-0.5 text-xs text-[var(--muted)]">
                  {adminTotal}
                </span>
              </div>
              <label className="mt-3 flex items-center gap-2 rounded-lg border border-[var(--line)] px-3 py-2 text-[var(--muted)]">
                <Search size={15} />
                <input
                  value={filter}
                  onChange={(event) => {
                    setFilter(event.target.value);
                    setAdminPage(1);
                  }}
                  placeholder="Tìm bài viết"
                  className="min-w-0 flex-1 bg-transparent text-sm text-[var(--ink)] outline-none"
                />
              </label>
            </div>
            <div className="max-h-[70vh] divide-y divide-[var(--line)] overflow-y-auto">
              {loadingPosts ? (
                <p className="p-4 text-sm text-[var(--muted)]">Đang tải bài viết…</p>
              ) : filteredPosts.length ? (
                filteredPosts.map((post) => (
                  <div
                    key={post.slug}
                    className={`p-3 ${activeSlug === post.slug ? "bg-[var(--soft)]" : ""}`}
                  >
                    <button
                      type="button"
                      onClick={() => void editArticle(post.slug)}
                      disabled={busy}
                      className="block w-full text-left disabled:opacity-60"
                    >
                      <span className="block text-sm font-medium leading-5">{post.title}</span>
                      <span className="mt-1 block truncate font-mono text-[10px] text-[var(--muted)]">
                        /{post.slug}
                      </span>
                      <span className="mt-1 block text-[11px] text-[var(--muted)]">
                        {post.date} · {post.category}
                        {post.published ? "" : " · Bản nháp"}
                      </span>
                    </button>
                    <div className="mt-2 flex justify-end gap-1">
                      <button
                        type="button"
                        aria-label={`Sửa ${post.title}`}
                        title="Sửa bài viết"
                        onClick={() => void editArticle(post.slug)}
                        disabled={busy}
                        className="rounded-md p-1.5 text-[var(--muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--accent-strong)]"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        aria-label={`Xóa ${post.title}`}
                        title="Xóa bài viết"
                        onClick={() => void removeArticle(post.slug)}
                        disabled={busy}
                        className="admin-danger-button rounded-md border-transparent p-1.5 disabled:opacity-50"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <p className="p-4 text-sm text-[var(--muted)]">
                  {filter ? "Không tìm thấy bài phù hợp." : "Chưa có bài viết."}
                </p>
              )}
            </div>
            {adminPages > 1 && (
              <div className="flex items-center justify-between border-t border-[var(--line)] p-3 text-xs text-[var(--muted)]">
                <button
                  type="button"
                  disabled={adminPage <= 1 || loadingPosts}
                  onClick={() => setAdminPage((page) => page - 1)}
                  className="rounded-md border border-[var(--line)] px-2 py-1 disabled:opacity-40"
                >
                  Trước
                </button>
                <span>
                  {adminPage} / {adminPages}
                </span>
                <button
                  type="button"
                  disabled={adminPage >= adminPages || loadingPosts}
                  onClick={() => setAdminPage((page) => page + 1)}
                  className="rounded-md border border-[var(--line)] px-2 py-1 disabled:opacity-40"
                >
                  Sau
                </button>
              </div>
            )}
          </section>

          <form id="admin-post-form" onSubmit={save} className="min-w-0 space-y-5">
            <label className="block">
              <span className="mb-2 block text-sm font-medium">Tiêu đề</span>
              <input
                required
                value={form.title}
                onChange={(event) => update("title", event.target.value)}
                className="w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-lg outline-none focus:border-[var(--accent)]"
                placeholder="Tiêu đề bài viết"
              />
            </label>
            {preview ? (
              <div className="min-h-[600px] rounded-xl border border-[var(--line)] bg-[var(--surface)] p-7">
                {previewLoading && (
                  <p className="mb-3 text-xs text-[var(--muted)]">Đang cập nhật bản xem trước…</p>
                )}
                <div className="prose" dangerouslySetInnerHTML={{ __html: previewHtml }} />
              </div>
            ) : (
              <div className="block">
                <label htmlFor="markdown-content" className="mb-2 block text-sm font-medium">
                  Nội dung Markdown
                </label>
                <div className="overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)] focus-within:border-[var(--accent)]">
                  <div className="flex flex-wrap gap-1 border-b border-[var(--line)] bg-[var(--soft)] p-2">
                    {toolbar.map((tool) => {
                      const Icon = tool.icon;
                      return (
                        <button
                          key={tool.label}
                          type="button"
                          title={tool.label}
                          aria-label={tool.label}
                          onClick={() => insertMarkdown(tool)}
                          className="grid h-8 min-w-8 place-items-center rounded-md px-2 text-xs text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--accent-strong)]"
                        >
                          <Icon size={15} />
                        </button>
                      );
                    })}
                    <span className="ml-auto self-center px-2 text-[10px] text-[var(--muted)]">
                      Markdown · GFM
                    </span>
                  </div>
                  <textarea
                    id="markdown-content"
                    ref={textareaRef}
                    required
                    rows={27}
                    value={form.content}
                    onChange={(event) => update("content", event.target.value)}
                    spellCheck={false}
                    className="w-full resize-y bg-transparent p-4 font-mono text-sm leading-6 outline-none"
                    placeholder="Viết nội dung Markdown…"
                  />
                </div>
                <p className="mt-2 text-xs leading-5 text-[var(--muted)]">
                  Chọn đoạn văn rồi dùng thanh công cụ để định dạng. Hỗ trợ Markdown, bảng, task list và các
                  cú pháp GFM.
                </p>
              </div>
            )}
            {message && (
              <p role="status" className="break-words text-sm text-[var(--accent-strong)]">
                {message}
              </p>
            )}
          </form>

          <aside className="space-y-4 lg:col-span-2 2xl:col-span-1 2xl:sticky 2xl:top-24">
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold">Thông tin bài viết</h2>
                {activeSlug && (
                  <span className="rounded-full bg-[var(--soft)] px-2 py-1 text-[10px] text-[var(--muted)]">
                    Đang sửa
                  </span>
                )}
              </div>
              <label className="mt-4 block text-sm">
                Slug
                <input
                  required
                  value={form.slug}
                  disabled={Boolean(activeSlug)}
                  onChange={(event) => update("slug", event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 font-mono text-sm outline-none focus:border-[var(--accent)] disabled:opacity-60"
                />
              </label>
              {activeSlug && (
                <p className="mt-1 text-[10px] text-[var(--muted)]">
                  Slug cố định để tránh mất liên kết bài viết.
                </p>
              )}
              <label className="mt-4 block text-sm">
                Mô tả SEO
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(event) => update("description", event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                  placeholder="Mô tả ngắn hiển thị trên Google"
                />
              </label>
              <label className="mt-4 block text-sm">
                Danh mục
                <input
                  value={form.category}
                  onChange={(event) => update("category", event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                />
              </label>
              <label className="mt-4 block text-sm">
                Thẻ, cách nhau bằng dấu phẩy
                <input
                  value={form.tags}
                  onChange={(event) => update("tags", event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                  placeholder="frontend, hệ thống, sản phẩm"
                />
              </label>
              <label className="mt-4 block text-sm">
                Ngày đăng
                <input
                  type="date"
                  value={form.date}
                  onChange={(event) => update("date", event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                />
              </label>
              <label className="mt-4 block text-sm">
                Ngày cập nhật (không bắt buộc)
                <input
                  type="date"
                  value={form.updated}
                  onChange={(event) => update("updated", event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2.5 text-sm outline-none focus:border-[var(--accent)]"
                />
              </label>
              <label className="mt-4 flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(event) => update("published", event.target.checked)}
                  className="h-4 w-4 accent-[var(--accent-strong)]"
                />
                Hiển thị công khai
              </label>
              <div className="mt-6 grid gap-2">
                <button
                  type="submit"
                  form="admin-post-form"
                  disabled={busy}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-strong)] px-4 py-3 font-medium text-[var(--accent-contrast)] hover:bg-[var(--accent)] disabled:opacity-60"
                >
                  <Save size={16} /> {busy ? "Đang lưu…" : activeSlug ? "Cập nhật bài viết" : "Tạo bài viết"}
                </button>
                {activeSlug && (
                  <button
                    type="button"
                    onClick={() => void removeArticle(activeSlug)}
                    disabled={busy}
                    className="admin-danger-button flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm disabled:opacity-60"
                  >
                    <Trash2 size={15} /> Xóa bài viết
                  </button>
                )}
              </div>
            </div>
            <div className="rounded-xl bg-[var(--soft)] p-4 text-xs leading-5 text-[var(--muted)]">
              <b>Chế độ lưu hiện tại</b>
              <br />
              Đặt <code>ARTICLE_STORAGE=local</code> để quản lý file trong content/posts; đặt{" "}
              <code>github</code> để lưu trực tiếp lên GitHub và tự triển khai.
            </div>
            {activeSlug && revisions.length > 0 && (
              <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5">
                <h2 className="font-semibold">Lịch sử phiên bản</h2>
                <div className="mt-3 space-y-2">
                  {revisions.slice(0, 10).map((revision) => (
                    <button
                      key={revision.filename}
                      type="button"
                      disabled={busy}
                      onClick={() => void restoreRevision(revision)}
                      className="block w-full rounded-md border border-[var(--line)] px-3 py-2 text-left text-xs text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
                    >
                      Khôi phục · {revision.createdAt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
