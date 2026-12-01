export const ARTICLE_BODY_LIMIT = 256_000;
export const PREVIEW_BODY_LIMIT = 200_000;

export class RequestBodyTooLargeError extends Error {
  constructor() {
    super("REQUEST_BODY_TOO_LARGE");
  }
}

export class InvalidJsonBodyError extends Error {
  constructor() {
    super("INVALID_JSON_BODY");
  }
}

export function requestOriginAllowed(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    const siteUrl = process.env.SITE_URL ?? "http://localhost:3000";
    return origin === new URL(request.url).origin || origin === new URL(siteUrl).origin;
  } catch {
    return false;
  }
}

export function bodyWithinLimit(request: Request, limit: number) {
  const contentLength = request.headers.get("content-length");
  return Boolean(contentLength) && Number.isFinite(Number(contentLength)) && Number(contentLength) <= limit;
}

export async function readJsonWithinLimit<T>(request: Request, limit: number): Promise<T> {
  const body = await request.text();
  if (Buffer.byteLength(body, "utf8") > limit) throw new RequestBodyTooLargeError();
  try {
    return JSON.parse(body) as T;
  } catch {
    throw new InvalidJsonBodyError();
  }
}
