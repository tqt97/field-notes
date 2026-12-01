import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fieldnotes — Ghi chép về công nghệ & công việc",
    short_name: "Fieldnotes",
    description: "Ghi chép thực tế về phần mềm, nghề phát triển sản phẩm và những điều đáng lưu giữ.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f7f8",
    theme_color: "#087f82",
    lang: "vi",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
      { src: "/apple-icon.svg", sizes: "180x180", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
