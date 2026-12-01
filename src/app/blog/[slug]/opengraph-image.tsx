import { ImageResponse } from "next/og";
import { DEFAULT_COVER, getSiteUrl } from "@/lib/constants";
import { getPost } from "@/lib/posts";

export const runtime = "nodejs";
export const alt = "Ảnh chia sẻ bài viết Fieldnotes";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const post = await getPost((await params).slug);
  const cover = new URL(post?.cover ?? DEFAULT_COVER, getSiteUrl()).toString();
  return new ImageResponse(
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px",
        background: "#071218",
        color: "#e7f5f3",
        fontFamily: "sans-serif",
      }}
    >
      <img
        src={cover}
        alt=""
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          opacity: 0.28,
        }}
      />
      <div
        style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, #071218ee, #07121888)" }}
      />
      <div style={{ display: "flex", color: "#77f0e3", fontSize: 28 }}>FIELDNOTES / CÔNG NGHỆ</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ display: "flex", color: "#77f0e3", fontSize: 22 }}>{post?.category ?? "Bài viết"}</div>
        <div style={{ display: "flex", fontSize: 58, fontWeight: 700, lineHeight: 1.08 }}>
          {post?.title ?? "Fieldnotes"}
        </div>
        <div style={{ display: "flex", color: "#8ba6a9", fontSize: 24 }}>
          {post?.description ?? "Ghi chép về công nghệ và cách hệ thống vận hành."}
        </div>
      </div>
      <div style={{ display: "flex", color: "#48d1c7", fontSize: 22 }}>fieldnotes.</div>
    </div>,
    size,
  );
}
