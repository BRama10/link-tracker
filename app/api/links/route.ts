import { NextRequest, NextResponse } from "next/server";
import { sql, ensureSchema } from "@/lib/db";
import { isValidSlug, randomSlug, normalizeTarget } from "@/lib/slug";
import { listLinks } from "@/lib/stats";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ links: await listLinks() });
}

export async function POST(req: NextRequest) {
  await ensureSchema();

  const contentType = req.headers.get("content-type") || "";
  let target = "";
  let slug = "";
  if (contentType.includes("application/json")) {
    const body = await req.json().catch(() => ({}));
    target = (body.target || "").toString();
    slug = (body.slug || "").toString();
  } else {
    const form = await req.formData();
    target = (form.get("target") || "").toString();
    slug = (form.get("slug") || "").toString();
  }

  const normalized = normalizeTarget(target);
  if (!normalized) {
    return NextResponse.json({ error: "Invalid target URL." }, { status: 400 });
  }

  slug = slug.trim();
  if (slug) {
    if (!isValidSlug(slug)) {
      return NextResponse.json(
        { error: "Slug must be 1-64 chars (a-z, 0-9, -, _) and not reserved." },
        { status: 400 },
      );
    }
  } else {
    // Generate a unique random slug, retrying on the off chance of collision.
    for (let i = 0; i < 5; i++) {
      const candidate = randomSlug(6);
      const exists = await sql`select 1 from links where slug = ${candidate} limit 1`;
      if (exists.length === 0) {
        slug = candidate;
        break;
      }
    }
    if (!slug) {
      return NextResponse.json({ error: "Could not allocate a slug." }, { status: 500 });
    }
  }

  try {
    const rows = await sql`
      insert into links (slug, target) values (${slug}, ${normalized})
      returning slug, target, created_at`;
    const wantsRedirect = !contentType.includes("application/json");
    if (wantsRedirect) {
      const url = req.nextUrl.clone();
      url.pathname = "/dashboard";
      url.search = "";
      return NextResponse.redirect(url, 303);
    }
    return NextResponse.json({ link: rows[0] }, { status: 201 });
  } catch (err) {
    const msg = String(err);
    if (msg.includes("duplicate") || msg.includes("unique")) {
      return NextResponse.json({ error: "That slug is already taken." }, { status: 409 });
    }
    console.error("[link-tracker] create link failed:", err);
    return NextResponse.json({ error: "Failed to create link." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  await ensureSchema();
  const slug = req.nextUrl.searchParams.get("slug");
  if (!slug) return NextResponse.json({ error: "Missing slug." }, { status: 400 });
  await sql`delete from links where slug = ${slug}`;
  return NextResponse.json({ ok: true });
}
