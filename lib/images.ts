/**
 * Normalizes and validates image URLs before they are handed to `next/image`
 * (or a plain `<img>`). Returns `null` when the value is empty, malformed or
 * uses a protocol that is not safe to render.
 *
 * Allowed values:
 * - Absolute http(s) URLs (e.g. ImgBB uploads, Unsplash defaults)
 * - Protocol-relative URLs (`//host/path`), upgraded to https
 * - Same-origin paths (`/images/foo.png`)
 * - `blob:` / `data:image` URLs used for local upload previews
 */
export function normalizeImageSrc(src?: string | null): string | null {
  if (typeof src !== "string") return null;

  const value = src.trim();
  if (!value) return null;

  if (value.startsWith("//")) {
    return normalizeImageSrc(`https:${value}`);
  }

  if (value.startsWith("/")) {
    // Reject control characters that could corrupt the rendered attribute.
    return /[\u0000-\u001f\u007f]/.test(value) ? null : value;
  }

  if (/^blob:/i.test(value)) return value;
  if (/^data:image\/[a-z0-9.+-]+(;[^,]*)?,/i.test(value)) return value;

  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (!url.hostname) return null;
    // Remote images must use HTTPS (matching next.config remotePatterns);
    // plain HTTP is only valid for local development hosts.
    if (url.protocol === "http:" && !["localhost", "127.0.0.1", "::1"].includes(url.hostname)) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function isSafeImageSrc(src?: string | null): src is string {
  return normalizeImageSrc(src) !== null;
}
