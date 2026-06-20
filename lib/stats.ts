import { sql, ensureSchema } from "@/lib/db";

export type Range = "24h" | "7d" | "30d" | "90d";

export type RangeSpec = {
  range: Range;
  since: string; // ISO timestamp
  unit: "hour" | "day";
};

export function resolveRange(range: string | undefined): RangeSpec {
  const r = (["24h", "7d", "30d", "90d"].includes(range ?? "") ? range : "24h") as Range;
  const now = Date.now();
  const hours = r === "24h" ? 24 : r === "7d" ? 24 * 7 : r === "30d" ? 24 * 30 : 24 * 90;
  const since = new Date(now - hours * 3600_000).toISOString();
  const unit: "hour" | "day" = r === "24h" ? "hour" : "day";
  return { range: r, since, unit };
}

export type Bucket = { t: string; count: number };
export type Breakdown = { label: string; count: number };

export type LinkStats = {
  total: number;
  uniques: number;
  series: Bucket[];
  countries: Breakdown[];
  cities: Breakdown[];
  devices: Breakdown[];
  browsers: Breakdown[];
  os: Breakdown[];
  referrers: Breakdown[];
  recent: RecentClick[];
};

export type RecentClick = {
  ts: string;
  country: string | null;
  city: string | null;
  device_type: string | null;
  browser: string | null;
  os: string | null;
  referrer: string | null;
};

function label(v: unknown, fallback = "Unknown"): string {
  const s = (v ?? "").toString().trim();
  return s === "" ? fallback : s;
}

/** Fill in empty buckets so the time chart has a continuous x-axis. */
function fillSeries(rows: { t: string; count: number }[], since: string, unit: "hour" | "day"): Bucket[] {
  const map = new Map<string, number>();
  for (const r of rows) {
    const key = new Date(r.t).toISOString();
    map.set(key, Number(r.count));
  }
  const stepMs = unit === "hour" ? 3600_000 : 86_400_000;
  const start = new Date(since).getTime();
  // Align start to the unit boundary.
  const startDate = new Date(start);
  if (unit === "hour") startDate.setUTCMinutes(0, 0, 0);
  else startDate.setUTCHours(0, 0, 0, 0);

  const out: Bucket[] = [];
  for (let t = startDate.getTime(); t <= Date.now(); t += stepMs) {
    const key = new Date(t).toISOString();
    out.push({ t: key, count: map.get(key) ?? 0 });
  }
  return out;
}

export async function getLinkStats(slug: string, spec: RangeSpec): Promise<LinkStats> {
  await ensureSchema();
  const { since, unit } = spec;

  const seriesRows =
    unit === "hour"
      ? await sql`
          select date_trunc('hour', ts) as t, count(*)::int as count
          from clicks where slug = ${slug} and ts >= ${since}::timestamptz
          group by 1 order by 1`
      : await sql`
          select date_trunc('day', ts) as t, count(*)::int as count
          from clicks where slug = ${slug} and ts >= ${since}::timestamptz
          group by 1 order by 1`;

  const [totals, countries, cities, devices, browsers, os, referrers, recent] =
    await Promise.all([
      sql`select count(*)::int as total, count(distinct ip_hash)::int as uniques
          from clicks where slug = ${slug} and ts >= ${since}::timestamptz`,
      sql`select country as label, count(*)::int as count from clicks
          where slug = ${slug} and ts >= ${since}::timestamptz
          group by country order by count desc limit 12`,
      sql`select city as label, count(*)::int as count from clicks
          where slug = ${slug} and ts >= ${since}::timestamptz
          group by city order by count desc limit 12`,
      sql`select device_type as label, count(*)::int as count from clicks
          where slug = ${slug} and ts >= ${since}::timestamptz
          group by device_type order by count desc limit 12`,
      sql`select browser as label, count(*)::int as count from clicks
          where slug = ${slug} and ts >= ${since}::timestamptz
          group by browser order by count desc limit 12`,
      sql`select os as label, count(*)::int as count from clicks
          where slug = ${slug} and ts >= ${since}::timestamptz
          group by os order by count desc limit 12`,
      sql`select referrer as label, count(*)::int as count from clicks
          where slug = ${slug} and ts >= ${since}::timestamptz
          group by referrer order by count desc limit 12`,
      sql`select ts, country, city, device_type, browser, os, referrer from clicks
          where slug = ${slug} and ts >= ${since}::timestamptz
          order by ts desc limit 50`,
    ]);

  const toBreakdown = (rows: Record<string, unknown>[], fb: string): Breakdown[] =>
    rows.map((r) => ({ label: label(r.label, fb), count: Number(r.count) }));

  return {
    total: Number(totals[0]?.total ?? 0),
    uniques: Number(totals[0]?.uniques ?? 0),
    series: fillSeries(seriesRows as { t: string; count: number }[], since, unit),
    countries: toBreakdown(countries as Record<string, unknown>[], "Unknown"),
    cities: toBreakdown(cities as Record<string, unknown>[], "Unknown"),
    devices: toBreakdown(devices as Record<string, unknown>[], "desktop"),
    browsers: toBreakdown(browsers as Record<string, unknown>[], "Unknown"),
    os: toBreakdown(os as Record<string, unknown>[], "Unknown"),
    referrers: toBreakdown(referrers as Record<string, unknown>[], "Direct / none"),
    recent: (recent as Record<string, unknown>[]).map((r) => ({
      ts: new Date(r.ts as string).toISOString(),
      country: (r.country as string) ?? null,
      city: (r.city as string) ?? null,
      device_type: (r.device_type as string) ?? null,
      browser: (r.browser as string) ?? null,
      os: (r.os as string) ?? null,
      referrer: (r.referrer as string) ?? null,
    })),
  };
}

export type LinkRow = {
  slug: string;
  target: string;
  created_at: string;
  clicks: number;
};

export async function listLinks(): Promise<LinkRow[]> {
  await ensureSchema();
  const rows = await sql`
    select l.slug, l.target, l.created_at, count(c.id)::int as clicks
    from links l
    left join clicks c on c.link_id = l.id
    group by l.id, l.slug, l.target, l.created_at
    order by l.created_at desc`;
  return (rows as Record<string, unknown>[]).map((r) => ({
    slug: r.slug as string,
    target: r.target as string,
    created_at: new Date(r.created_at as string).toISOString(),
    clicks: Number(r.clicks),
  }));
}
