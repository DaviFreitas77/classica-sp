"use client";

/**
 * FilterBar — venue selector, date-range inputs and featured toggle.
 * Updates the URL search params on change (no form submit needed).
 * Client component so it can react to user interaction.
 */

import { useTranslations } from "next-intl";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useCallback } from "react";
import type { Venue } from "@/lib/types";

interface Props {
  venues: Venue[];
}

export default function FilterBar({ venues }: Props) {
  const t = useTranslations("events");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const setParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      params.delete("page"); // reset page on filter change
      router.push(`${pathname}?${params.toString()}`);
    },
    [router, pathname, searchParams]
  );

  function clear() {
    router.push(pathname);
  }

  const hasFilters =
    searchParams.has("venue") ||
    searchParams.has("date_from") ||
    searchParams.has("date_to") ||
    searchParams.has("featured");

  return (
    <div
      className="flex flex-wrap gap-3 items-end p-4 rounded-xl"
      style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
    >
      {/* Venue */}
      <div className="flex flex-col gap-1 min-w-[160px]">
        <label className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
          {t("filter_venue")}
        </label>
        <select
          value={searchParams.get("venue") ?? ""}
          onChange={(e) => setParam("venue", e.target.value)}
          className="rounded-md px-3 py-2 text-sm focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-gold)]"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border)",
            color: "var(--text-primary)",
          }}
        >
          <option value="">{t("filter_venue_all")}</option>
          {venues.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </div>

      {/* Date from */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
          {t("filter_date_from")}
        </label>
        <input
          type="date"
          value={searchParams.get("date_from") ?? ""}
          onChange={(e) => setParam("date_from", e.target.value)}
          className="rounded-md px-3 py-2 text-sm focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-gold)]"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border)",
            color: "var(--text-primary)",
            colorScheme: "dark",
          }}
        />
      </div>

      {/* Date to */}
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
          {t("filter_date_to")}
        </label>
        <input
          type="date"
          value={searchParams.get("date_to") ?? ""}
          onChange={(e) => setParam("date_to", e.target.value)}
          className="rounded-md px-3 py-2 text-sm focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent-gold)]"
          style={{
            background: "var(--bg-surface)",
            border: "1px solid var(--border)",
            color: "var(--text-primary)",
            colorScheme: "dark",
          }}
        />
      </div>

      {/* Featured toggle */}
      <label className="flex items-center gap-2 cursor-pointer select-none py-2">
        <input
          type="checkbox"
          checked={searchParams.get("featured") === "true"}
          onChange={(e) => setParam("featured", e.target.checked ? "true" : "")}
          className="accent-[var(--accent-gold)] w-4 h-4"
        />
        <span className="text-sm" style={{ color: "var(--text-muted)" }}>
          {t("filter_featured")}
        </span>
      </label>

      {/* Clear */}
      {hasFilters && (
        <button
          onClick={clear}
          className="px-3 py-2 text-xs rounded-md transition-colors cursor-pointer"
          style={{
            border: "1px solid var(--border)",
            color: "var(--text-muted)",
            background: "transparent",
          }}
        >
          {t("filter_clear")}
        </button>
      )}
    </div>
  );
}
