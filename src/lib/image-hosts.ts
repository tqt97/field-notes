import { coversEnabled, socialImagesEnabled } from "./constants";

const HOSTNAME_PATTERN =
  /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*$/;

export function getAllowedImageHosts() {
  return (process.env.IMAGE_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter((host) => HOSTNAME_PATTERN.test(host));
}

export function isAllowedCover(value: string) {
  const cover = value.trim();
  if (!cover) return true;
  if (cover.startsWith("/") && !cover.startsWith("//") && !cover.includes("\\")) return true;
  try {
    const url = new URL(cover);
    return url.protocol === "https:" && getAllowedImageHosts().includes(url.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function normalizeCover(value: unknown) {
  if (!coversEnabled() && !socialImagesEnabled()) return undefined;
  const cover = String(value ?? "").trim();
  return isAllowedCover(cover) ? cover || undefined : undefined;
}
