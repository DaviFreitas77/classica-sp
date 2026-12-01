/**
 * app/sitemap.ts
 *
 * Generates a dynamic XML sitemap consumed by Google Search Console and
 * other crawlers.  Called at build time (SSG) and revalidated on-demand.
 *
 * Includes:
 *   - Static locale pages (home, events listing, suggest)
 *   - All individual event pages (both PT and EN variants)
 */

import type { MetadataRoute } from "next";
import { createClient } from "@/lib/supabase/server";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "https://classicasp.com.br";
const LOCALES = ["pt", "en"] as const;

// Revalidate the sitemap daily
export const revalidate = 86400;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  // ─── Static pages ──────────────────────────────────────────────────────────
  const staticPaths = ["", "/events", "/suggest"];

  for (const locale of LOCALES) {
    for (const path of staticPaths) {
      entries.push({
        url: `${APP_URL}/${locale}${path}`,
        lastModified: new Date(),
        changeFrequency: path === "" ? "daily" : "weekly",
        priority: path === "" ? 1.0 : 0.8,
        alternates: {
          languages: Object.fromEntries(
            LOCALES.map((l) => [l, `${APP_URL}/${l}${path}`])
          ),
        },
      });
    }
  }

  // ─── Event detail pages ────────────────────────────────────────────────────
  try {
    const supabase = await createClient();
    const { data: events } = await supabase
      .from("events")
      .select("id, updated_at")
      .order("start_at", { ascending: false })
      .limit(1000);

    for (const event of events ?? []) {
      for (const locale of LOCALES) {
        entries.push({
          url: `${APP_URL}/${locale}/events/${event.id}`,
          lastModified: new Date(event.updated_at),
          changeFrequency: "weekly",
          priority: 0.7,
          alternates: {
            languages: Object.fromEntries(
              LOCALES.map((l) => [l, `${APP_URL}/${l}/events/${event.id}`])
            ),
          },
        });
      }
    }
  } catch {
    // If DB is unavailable during build, return static pages only
  }

  return entries;
}
