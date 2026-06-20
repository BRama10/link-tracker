import Link from "next/link";
import { headers } from "next/headers";
import { listLinks } from "@/lib/stats";
import CopyButton from "@/components/CopyButton";
import DeleteLinkButton from "@/components/DeleteLinkButton";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const links = await listLinks();
  const h = await headers();
  const host = h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.includes("localhost") ? "http" : "https");
  const base = `${proto}://${host}`;

  return (
    <main className="max-w-4xl mx-auto px-4 py-10 space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Link Tracker</h1>
          <p className="text-sm text-neutral-400">{links.length} link{links.length === 1 ? "" : "s"}</p>
        </div>
        <form action="/api/logout" method="post">
          <button className="text-xs rounded-md border border-border px-3 py-1.5 text-neutral-400 hover:text-white transition-colors">
            Sign out
          </button>
        </form>
      </header>

      {/* Create form */}
      <form
        action="/api/links"
        method="post"
        className="bg-panel border border-border rounded-2xl p-5 space-y-3"
      >
        <h2 className="text-sm font-medium text-neutral-300">Create a tracked link</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            name="target"
            required
            placeholder="https://example.com/page-to-track"
            className="flex-1 rounded-lg bg-bg border border-border px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <input
            name="slug"
            placeholder="custom-slug (optional)"
            className="sm:w-56 rounded-lg bg-bg border border-border px-3 py-2 text-sm outline-none focus:border-accent"
          />
          <button className="rounded-lg bg-accent hover:bg-indigo-500 transition-colors px-4 py-2 text-sm font-medium text-white">
            Create
          </button>
        </div>
      </form>

      {/* Links list */}
      <section className="space-y-3">
        {links.length === 0 ? (
          <p className="text-sm text-neutral-500 text-center py-10">
            No links yet. Create one above to start tracking clicks.
          </p>
        ) : (
          links.map((l) => {
            const shortUrl = `${base}/${l.slug}`;
            return (
              <div
                key={l.slug}
                className="bg-panel border border-border rounded-xl p-4 flex items-center gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/dashboard/${l.slug}`}
                      className="font-medium text-white hover:text-accent transition-colors"
                    >
                      /{l.slug}
                    </Link>
                    <CopyButton text={shortUrl} />
                  </div>
                  <p className="text-xs text-neutral-500 truncate mt-0.5">→ {l.target}</p>
                </div>
                <div className="text-right">
                  <div className="text-lg font-semibold tabular-nums">{l.clicks}</div>
                  <div className="text-[11px] text-neutral-500">clicks</div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <Link
                    href={`/dashboard/${l.slug}`}
                    className="text-xs rounded-md border border-border px-2 py-1 text-neutral-400 hover:text-white hover:border-accent transition-colors text-center"
                  >
                    Stats
                  </Link>
                  <DeleteLinkButton slug={l.slug} />
                </div>
              </div>
            );
          })
        )}
      </section>
    </main>
  );
}
