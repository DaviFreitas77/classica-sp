"use client";

import { useState, useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { runScraperAction } from "@/lib/actions/scraper";

export default function RunScraperButtonClient() {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<string | null>(null);

  function handleRun() {
    setResult(null);
    startTransition(async () => {
      const res = await runScraperAction();
      setResult(res.ok ? "✅ Concluído" : `⚠️ ${res.error ?? "Concluído c/ erros"}`);
    });
  }

  return (
    <div className="flex flex-col gap-1.5 px-1">
      <button
        onClick={handleRun}
        disabled={isPending}
        className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer hover:bg-[var(--bg-card)]"
        style={{
          color: "var(--text-muted)",
          border: "1px solid var(--border)",
        }}
      >
        <RefreshCw size={13} className={isPending ? "animate-spin" : ""} />
        {isPending ? "Executando…" : "Executar scraper"}
      </button>
      {result && (
        <p className="text-xs px-1" style={{ color: "var(--text-muted)" }}>
          {result}
        </p>
      )}
    </div>
  );
}
