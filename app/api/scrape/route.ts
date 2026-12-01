/**
 * POST /api/scrape
 * Vercel Cron Job endpoint — triggers all scrapers server-side.
 *
 * Protected by a shared secret in the Authorization header:
 *   Authorization: Bearer <CRON_SECRET>
 *
 * vercel.json cron config:
 *   { "crons": [{ "path": "/api/scrape", "schedule": "0 6 * * *" }] }
 *
 * The scraper logic runs directly here (no child process) so it works inside
 * Vercel's serverless function environment. Cheerio is a pure-JS library and
 * runs fine in the Edge-compatible Node.js runtime.
 */

import { NextRequest, NextResponse } from "next/server";
import { scrapeOsesp } from "@/services/scraper/scrapers/osesp";
import { scrapeMunicipal } from "@/services/scraper/scrapers/municipal";
import { scrapeSaoPedro } from "@/services/scraper/scrapers/saopedro";
import { scrapeCulturaArtistica } from "@/services/scraper/scrapers/culturaartistica";
import { upsertEvents, type ScrapedEvent } from "@/services/scraper/lib/upsertEvents";

export const runtime = "nodejs";
// Allow up to 5 min for all scrapers to finish (Vercel Pro/max 300s)
export const maxDuration = 300;

interface ScraperResult {
  source: string;
  scraped: number;
  upserted: number;
  error?: string;
}

async function runScraper(
  name: string,
  fn: () => Promise<ScrapedEvent[]>
): Promise<ScraperResult> {
  try {
    const events = await fn();
    const upserted = await upsertEvents(events);
    return { source: name, scraped: events.length, upserted };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { source: name, scraped: 0, upserted: 0, error: message };
  }
}

export async function POST(req: NextRequest) {
  // Verify shared secret
  const authHeader = req.headers.get("authorization") ?? "";
  const secret = process.env.CRON_SECRET;

  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const results = await Promise.allSettled([
    runScraper("osesp", scrapeOsesp),
    runScraper("municipal", scrapeMunicipal),
    runScraper("saopedro", scrapeSaoPedro),
    runScraper("culturaartistica", scrapeCulturaArtistica),
  ]);

  const summary: ScraperResult[] = results.map((r) =>
    r.status === "fulfilled"
      ? r.value
      : { source: "unknown", scraped: 0, upserted: 0, error: String(r.reason) }
  );

  const hasError = summary.some((r) => !!r.error);

  return NextResponse.json(
    { ok: !hasError, results: summary },
    { status: hasError ? 207 : 200 }
  );
}
