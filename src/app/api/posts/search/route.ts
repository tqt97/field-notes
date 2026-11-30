import { NextResponse } from "next/server";
import { searchPosts, toPostSummary } from "@/lib/posts";

export const revalidate = 60;

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim().toLocaleLowerCase("vi") ?? "";
  if (!query) return NextResponse.json({ posts: [] });
  if (query.length > 120) return NextResponse.json({ error: "Từ khóa tìm kiếm quá dài." }, { status: 400 });

  const matches = await searchPosts(query);
  return NextResponse.json({ posts: matches.map(toPostSummary) });
}
