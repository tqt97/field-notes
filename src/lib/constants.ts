export const DEFAULT_COVER = "/images/default-cover.webp";
export function coversEnabled() {
  return /^(1|true|yes|on)$/i.test(process.env.ENABLE_COVERS ?? "false");
}
export function getSiteUrl() {
  return (process.env.SITE_URL ?? "http://localhost:3000").trim().replace(/\/+$/, "");
}
