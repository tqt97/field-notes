import type { NextConfig } from "next";
import { getAllowedImageHosts } from "./src/lib/image-hosts";
const imageHosts = getAllowedImageHosts();
const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  images: {
    remotePatterns: [...imageHosts.map((hostname) => ({ protocol: "https" as const, hostname }))],
  },
};
export default nextConfig;
