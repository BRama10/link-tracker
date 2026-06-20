import type { Breakdown as BreakdownRow } from "@/lib/stats";

// Country code → flag emoji (works for ISO-3166 alpha-2 codes from Vercel).
function flag(code: string): string {
  if (!/^[A-Za-z]{2}$/.test(code)) return "";
  const cc = code.toUpperCase();
  return String.fromCodePoint(...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

export function BreakdownList({
  title,
  rows,
  total,
  withFlags = false,
}: {
  title: string;
  rows: BreakdownRow[];
  total: number;
  withFlags?: boolean;
}) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="bg-panel border border-border rounded-xl p-4">
      <h3 className="text-sm font-medium text-neutral-300 mb-3">{title}</h3>
      {rows.length === 0 ? (
        <p className="text-xs text-neutral-600">No data yet.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => {
            const pct = total > 0 ? Math.round((r.count / total) * 100) : 0;
            return (
              <li key={r.label} className="relative">
                <div
                  className="absolute inset-y-0 left-0 rounded bg-accent/15"
                  style={{ width: `${(r.count / max) * 100}%` }}
                />
                <div className="relative flex items-center justify-between px-2 py-1 text-sm">
                  <span className="truncate">
                    {withFlags && r.label.length === 2 ? `${flag(r.label)} ` : ""}
                    {r.label}
                  </span>
                  <span className="tabular-nums text-neutral-400 text-xs shrink-0 ml-2">
                    {r.count} · {pct}%
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
