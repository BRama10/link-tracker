// Slugs collide with top-level routes, so reserve the app's own paths and keep
// slugs to a safe URL charset.
export const RESERVED = new Set([
  "api",
  "dashboard",
  "login",
  "logout",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

const SLUG_RE = /^[a-zA-Z0-9_-]{1,64}$/;

export function isValidSlug(slug: string): boolean {
  return SLUG_RE.test(slug) && !RESERVED.has(slug.toLowerCase());
}

export function randomSlug(len = 6): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789"; // no easily-confused chars
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < len; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

export function normalizeTarget(raw: string): string | null {
  let url = raw.trim();
  if (!url) return null;
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}
