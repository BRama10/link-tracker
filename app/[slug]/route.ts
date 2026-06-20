import { NextRequest, NextResponse } from "next/server";
import { UAParser } from "ua-parser-js";
import { waitUntil } from "@vercel/functions";
import { sql, ensureSchema } from "@/lib/db";
import { extractGeo } from "@/lib/geo";
import { hashIp } from "@/lib/auth";

// Edge runtime: lowest latency globally, and Vercel's geo headers are right
// there on the request. The Neon HTTP driver works here because it uses fetch.
export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;

  await ensureSchema();
  const rows = await sql`select id, target from links where slug = ${slug} limit 1`;
  if (rows.length === 0) {
    return new NextResponse("Link not found", { status: 404 });
  }
  const link = rows[0] as { id: number; target: string };

  // Log in the background via waitUntil so the redirect is never blocked by
  // the insert — the user is forwarded immediately.
  waitUntil(logClick(req, slug, link.id));

  return NextResponse.redirect(link.target, 302);
}

async function logClick(req: NextRequest, slug: string, linkId: number): Promise<void> {
  try {
    const uaString = req.headers.get("user-agent") || "";
    const ua = new UAParser(uaString).getResult();
    const geo = extractGeo(req);
    const referrer = req.headers.get("referer");
    const ipHash = await hashIp(req.headers.get("x-forwarded-for"));

    await sql`
      insert into clicks
        (slug, link_id, country, region, city, latitude, longitude, timezone,
         browser, os, device_type, referrer, ip_hash)
      values
        (${slug}, ${linkId}, ${geo.country}, ${geo.region}, ${geo.city},
         ${geo.latitude}, ${geo.longitude}, ${geo.timezone},
         ${ua.browser.name ?? null}, ${ua.os.name ?? null},
         ${ua.device.type ?? "desktop"}, ${referrer}, ${ipHash})`;
  } catch (err) {
    // Never let logging failures affect the user experience.
    console.error("[link-tracker] logClick failed:", err);
  }
}
