import type { NextRequest } from "next/server";

export type Geo = {
  country: string | null;
  region: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  timezone: string | null;
};

function num(v: string | null): number | null {
  if (!v) return null;
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
}

function decode(v: string | null): string | null {
  if (!v) return null;
  try {
    // Vercel URL-encodes city names (e.g. "San%20Francisco").
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}

/**
 * Vercel injects these headers on every request at no cost and with no rate
 * limit — that's the whole reason this project lives on Vercel. Locally they
 * will be absent (everything comes back null), which is expected.
 */
export function extractGeo(req: NextRequest): Geo {
  const h = req.headers;
  return {
    country: h.get("x-vercel-ip-country") || null,
    region: h.get("x-vercel-ip-country-region") || null,
    city: decode(h.get("x-vercel-ip-city")),
    latitude: num(h.get("x-vercel-ip-latitude")),
    longitude: num(h.get("x-vercel-ip-longitude")),
    timezone: h.get("x-vercel-ip-timezone") || null,
  };
}
