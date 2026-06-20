"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteLinkButton({ slug }: { slug: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        if (!confirm(`Delete /${slug} and all its click data?`)) return;
        setBusy(true);
        await fetch(`/api/links?slug=${encodeURIComponent(slug)}`, { method: "DELETE" });
        router.refresh();
        setBusy(false);
      }}
      className="text-xs rounded-md border border-border px-2 py-1 text-neutral-500 hover:text-red-400 hover:border-red-500/50 transition-colors disabled:opacity-50"
    >
      {busy ? "…" : "Delete"}
    </button>
  );
}
