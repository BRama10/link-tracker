import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { sql, ensureSchema } from "@/lib/db";
import { getLinkStats, resolveRange, type Range } from "@/lib/stats";
import { ClicksOverTime } from "@/components/Charts";
import { BreakdownList } from "@/components/Breakdown";
import CopyButton from "@/components/CopyButton";

export const dynamic = "force-dynamic";

const RANGES: { key: Range; label: string }[] = [
  { key: "24h", label: "24 hours" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "90d", label: "90 days" },
];

export default async function LinkStatsPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ range?: string }>;
}) {
  const { slug } = await params;
  const { range } = await searchParams;

  await ensureSchema();
  const linkRows = await sql`select slug, target, created_at from links where slug = ${slug} limit 1`;
  if (linkRows.length === 0) notFound();
  const link = linkRows[0] as { slug: string; target: string; created_at: string };

  const spec = resolveRange(range);
  const stats = await getLinkStats(slug, spec);

  const h = await headers();
  const host = h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
  const shortUrl = `${proto}://${host}/${slug}`;

  return (
    <main className="max-w-5xl mx-auto px-4 py-10 space-y-8">
      <header className="space-y-3">
        <Link href="/dashboard" className="text-xs text-neutral-500 hover:text-white transition-colors">
          ← All links
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">/{link.slug}</h1>
          <CopyButton text={shortUrl} />
        </div>
        <p className="text-sm text-neutral-500 truncate">→ {link.target}</p>
      </header>

      {/* Range selector */}
      <div className="flex gap-2">
        {RANGES.map((r) => (
          <Link
            key={r.key}
            href={`/dashboard/${slug}?range=${r.key}`}
            className={`text-xs rounded-md px-3 py-1.5 border transition-colors ${
              spec.range === r.key
                ? "bg-accent border-accent text-white"
                : "border-border text-neutral-400 hover:text-white"
            }`}
          >
            {r.label}
          </Link>
        ))}
      </div>

      {/* Totals */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Stat label="Total clicks" value={stats.total} />
        <Stat label="Unique visitors" value={stats.uniques} />
        <Stat
          label="Avg / hour"
          value={
            spec.range === "24h"
              ? Math.round((stats.total / 24) * 10) / 10
              : Math.round((stats.total / (stats.series.length || 1)) * 10) / 10
          }
          suffix={spec.unit === "hour" ? "/hr" : "/day"}
        />
      </div>

      {/* Time series */}
      <section className="bg-panel border border-border rounded-xl p-4">
        <h2 className="text-sm font-medium text-neutral-300 mb-3">
          Clicks per {spec.unit}
        </h2>
        <ClicksOverTime data={stats.series} unit={spec.unit} />
      </section>

      {/* Breakdowns */}
      <section className="grid sm:grid-cols-2 gap-4">
        <BreakdownList title="Countries" rows={stats.countries} total={stats.total} withFlags />
        <BreakdownList title="Cities" rows={stats.cities} total={stats.total} />
        <BreakdownList title="Devices" rows={stats.devices} total={stats.total} />
        <BreakdownList title="Browsers" rows={stats.browsers} total={stats.total} />
        <BreakdownList title="Operating systems" rows={stats.os} total={stats.total} />
        <BreakdownList title="Referrers" rows={stats.referrers} total={stats.total} />
      </section>

      {/* Recent clicks */}
      <section className="bg-panel border border-border rounded-xl p-4">
        <h2 className="text-sm font-medium text-neutral-300 mb-3">Recent clicks</h2>
        {stats.recent.length === 0 ? (
          <p className="text-xs text-neutral-600">No clicks yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-neutral-500 border-b border-border">
                  <th className="py-2 pr-4 font-normal">Time (UTC)</th>
                  <th className="py-2 pr-4 font-normal">Location</th>
                  <th className="py-2 pr-4 font-normal">Device</th>
                  <th className="py-2 pr-4 font-normal">Browser / OS</th>
                  <th className="py-2 font-normal">Referrer</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent.map((c, i) => (
                  <tr key={i} className="border-b border-border/50 last:border-0">
                    <td className="py-2 pr-4 text-neutral-400 whitespace-nowrap tabular-nums">
                      {new Date(c.ts).toISOString().slice(0, 16).replace("T", " ")}
                    </td>
                    <td className="py-2 pr-4">
                      {[c.city, c.country].filter(Boolean).join(", ") || "—"}
                    </td>
                    <td className="py-2 pr-4">{c.device_type || "—"}</td>
                    <td className="py-2 pr-4">
                      {[c.browser, c.os].filter(Boolean).join(" / ") || "—"}
                    </td>
                    <td className="py-2 max-w-[16rem] truncate text-neutral-400">
                      {c.referrer || "Direct"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

function Stat({ label, value, suffix }: { label: string; value: number; suffix?: string }) {
  return (
    <div className="bg-panel border border-border rounded-xl p-4">
      <div className="text-2xl font-semibold tabular-nums">
        {value}
        {suffix ? <span className="text-sm text-neutral-500 ml-1">{suffix}</span> : null}
      </div>
      <div className="text-xs text-neutral-500 mt-1">{label}</div>
    </div>
  );
}
