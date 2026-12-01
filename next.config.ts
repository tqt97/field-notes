import type { NextConfig } from "next";
import { coversEnabled } from "./src/lib/constants";
import { getAllowedImageHosts } from "./src/lib/image-hosts";
const imageHosts = getAllowedImageHosts();
const nextConfig: NextConfig = {
  poweredByHeader: false,
  compress: true,
  outputFileTracingRoot: process.cwd(),
  images: {
    remotePatterns: coversEnabled()
      ? [...imageHosts.map((hostname) => ({ protocol: "https" as const, hostname }))]
      : [],
  },
};
export default nextConfig;
