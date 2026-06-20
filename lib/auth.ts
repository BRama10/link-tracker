// Minimal single-password auth, good enough for a personal tool. The session
// cookie stores a token derived from the admin password + a secret, so the
// raw password is never persisted in the browser. Uses Web Crypto so it runs
// in both the Edge (middleware) and Node.js runtimes.

const SECRET = process.env.AUTH_SECRET || "change-me-in-prod";

async function sha256hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Token that proves the holder knows the admin password. */
export async function sessionToken(): Promise<string> {
  const password = process.env.ADMIN_PASSWORD || "";
  return sha256hex(`session:${password}:${SECRET}`);
}

export async function verifyToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  if (!process.env.ADMIN_PASSWORD) return false;
  const expected = await sessionToken();
  // Length-equal compare; timing isn't a real concern for a personal tool.
  return token.length === expected.length && token === expected;
}

export async function checkPassword(input: string): Promise<boolean> {
  const password = process.env.ADMIN_PASSWORD || "";
  if (!password) return false;
  return input === password;
}

/** One-way, salted hash of an IP for unique-visitor counting without storing PII. */
export async function hashIp(ip: string | null): Promise<string | null> {
  if (!ip) return null;
  // x-forwarded-for can be a comma list; take the first (client) address.
  const first = ip.split(",")[0].trim();
  if (!first) return null;
  return (await sha256hex(`${first}:${SECRET}`)).slice(0, 32);
}

export const SESSION_COOKIE = "session";
