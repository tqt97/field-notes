import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "tqt97.blog — Những chi tiết đáng giữ lại",
    short_name: "tqt97.blog",
    description: "Những chi tiết đáng giữ lại khi xây phần mềm.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4f1ea",
    theme_color: "#c65d3a",
    lang: "vi",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
      { src: "/apple-icon.svg", sizes: "180x180", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
