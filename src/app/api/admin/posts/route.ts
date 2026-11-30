import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { COOKIE_NAME, validSession } from "@/lib/auth";
import { saveArticle } from "@/lib/storage";
export const runtime = "nodejs";
export async function POST(req: Request) {
  const jar = await cookies();
  if (!validSession(jar.get(COOKIE_NAME)?.value))
    return NextResponse.json({ error: "Bạn cần đăng nhập lại." }, { status: 401 });
  const data = await req.json();
  const title = String(data.title ?? "").trim();
  const slug = String(data.slug ?? "")
    .trim()
    .toLowerCase();
  const description = String(data.description ?? "").trim();
  const category = String(data.category ?? "General").trim();
  const tags = String(data.tags ?? "")
    .split(",")
    .map((x: string) => x.trim())
    .filter(Boolean);
  const content = String(data.content ?? "").trim();
  const date = String(data.date ?? new Date().toISOString().slice(0, 10));
  if (!title || !content)
    return NextResponse.json({ error: "Tiêu đề và nội dung không được để trống." }, { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date))
    return NextResponse.json({ error: "Ngày đăng không hợp lệ." }, { status: 400 });
  const parsedDate = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date)
    return NextResponse.json({ error: "Ngày đăng không hợp lệ." }, { status: 400 });
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
    return NextResponse.json({ error: "Slug chỉ gồm chữ thường, số và dấu gạch ngang." }, { status: 400 });
  const markdown = `---\ntitle: ${JSON.stringify(title)}\ndescription: ${JSON.stringify(description)}\ndate: ${JSON.stringify(date)}\ncategory: ${JSON.stringify(category)}\ntags: ${JSON.stringify(tags)}\npublished: true\n---\n\n${content}\n`;
  try {
    const result = await saveArticle(slug, markdown);
    revalidateTag("posts");
    return NextResponse.json(result, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Không thể lưu bài." },
      { status: 500 },
    );
  }
}
