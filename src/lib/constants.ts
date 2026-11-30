export const DEFAULT_COVER = "/images/default-cover.webp";
export function getSiteUrl() {
  return (process.env.SITE_URL ?? "http://localhost:3000").trim().replace(/\/+$/, "");
}
