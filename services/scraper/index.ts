
/**
 * index.ts — Scraper runner
 * Calls all scrapers in sequence, upserts results, and logs per-source outcome.
 *
 * Usage:
 *   cd services/scraper && npm run scrape
 * or from repo root:
 *   npm run scrape
 *
 * Required env vars (can be in .env.local at repo root or a local .env here):
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   OSESP_VENUE_ID
 *   MUNICIPAL_VENUE_ID
 *   SAO_PEDRO_VENUE_ID
 *   CULTURA_VENUE_ID
 */

import * as dotenv from "dotenv";
import * as path from "path";

// Load .env.local from repo root (two levels up from services/scraper/)
dotenv.config({ path: path.resolve(__dirname, "../../.env.local") });
// Also try a local .env if present
dotenv.config({ path: path.resolve(__dirname, ".env") });

import { scrapeOsesp } from "./scrapers/osesp";
import { scrapeMunicipal } from "./scrapers/municipal";
import { scrapeSaoPedro } from "./scrapers/saopedro";
import { scrapeCulturaArtistica } from "./scrapers/culturaartistica";
import { upsertEvents, type ScrapedEvent } from "./lib/upsertEvents";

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
    console.error(`[${name}] Error: ${message}`);
    return { source: name, scraped: 0, upserted: 0, error: message };
  }
}

async function main() {
  console.log("🎼 Clássica SP — Scraper starting\n");
  const start = Date.now();

  const results = await Promise.allSettled([
    runScraper("osesp", scrapeOsesp),
    runScraper("municipal", scrapeMunicipal),
    runScraper("saopedro", scrapeSaoPedro),
    runScraper("culturaartistica", scrapeCulturaArtistica),
  ]);

  console.log("\n──────────────────────────────────────────");
  console.log("Source              Scraped  Upserted  Status");
  console.log("──────────────────────────────────────────");

  let anyError = false;

  for (const result of results) {
    if (result.status === "rejected") {
      console.log(`${"<unknown>".padEnd(20)}  —        —         ❌ ${result.reason}`);
      anyError = true;
    } else {
      const r = result.value;
      const status = r.error ? `❌ ${r.error}` : "✅";
      if (r.error) anyError = true;
      console.log(
        `${r.source.padEnd(20)}  ${String(r.scraped).padEnd(7)}  ${String(r.upserted).padEnd(8)}  ${status}`
      );
    }
  }

  const elapsed = ((Date.now() - start) / 1000).toFixed(1);
  console.log("──────────────────────────────────────────");
  console.log(`\nDone in ${elapsed}s\n`);

  // Exit with non-zero if any scraper failed (useful for CI/cron alerting)
  if (anyError) process.exit(1);
}

main();
