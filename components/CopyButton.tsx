"use client";

import { useState } from "react";

export default function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1200);
        } catch {
          /* ignore */
        }
      }}
      className="text-xs rounded-md border border-border px-2 py-1 text-neutral-400 hover:text-white hover:border-accent transition-colors"
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
