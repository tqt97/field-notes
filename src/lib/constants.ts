export const DEFAULT_COVER = "/images/default-cover.webp";
function envFlag(name: string, fallback: boolean) {
  const value = process.env[name];
  return value === undefined ? fallback : /^(1|true|yes|on)$/i.test(value);
}
export function coversEnabled() {
  return envFlag("ENABLE_COVERS", false);
}
export function socialImagesEnabled() {
  return envFlag("ENABLE_SOCIAL_IMAGES", true);
}
export function getSiteUrl() {
  return (process.env.SITE_URL ?? "http://localhost:3000").trim().replace(/\/+$/, "");
}
