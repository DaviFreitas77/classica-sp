
/**
 * index.ts — Scraper runner
 * Calls all scrapers in sequence, upserts results, and logs per-source outcome.
 *
 * Usage:
 *   cd services/scraper && npm run scrape
 * or from repo root:
 *   npm run scrape
 *
 * Required env vars (can be in .env.local/.env at repo root or a local .env here):
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   OSESP_VENUE_ID
 *   MUNICIPAL_VENUE_ID
 *   SAO_PEDRO_VENUE_ID
 *   CULTURA_VENUE_ID
 */

import * as dotenv from "dotenv";
import * as path from "path";
import { fileURLToPath } from "node:url";
import type { ScrapedEvent } from "./lib/upsertEvents";

const scraperDir = path.dirname(fileURLToPath(import.meta.url));

// Load environment files before dynamically importing modules that use them.
dotenv.config({ path: path.resolve(scraperDir, "../../.env.local") });
dotenv.config({ path: path.resolve(scraperDir, "../../.env") });
// Also try a local .env if present
dotenv.config({ path: path.resolve(scraperDir, ".env") });

interface ScraperResult {
  source: string;
  scraped: number;
  upserted: number;
  error?: string;
}

type UpsertEvents = (events: ScrapedEvent[]) => Promise<number>;

async function runScraper(
  name: string,
  fn: () => Promise<ScrapedEvent[]>,
  upsertEvents: UpsertEvents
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
  const [
    { scrapeOsesp },
    { scrapeMunicipal },
    { scrapeSaoPedro },
    { scrapeCulturaArtistica },
    { upsertEvents },
  ] = await Promise.all([
    import("./scrapers/osesp"),
    import("./scrapers/municipal"),
    import("./scrapers/saopedro"),
    import("./scrapers/culturaartistica"),
    import("./lib/upsertEvents"),
  ]);

  console.log("🎼 Clássica SP — Scraper starting\n");
  const start = Date.now();

  const results = await Promise.allSettled([
    runScraper("osesp", scrapeOsesp, upsertEvents),
    runScraper("municipal", scrapeMunicipal, upsertEvents),
    runScraper("saopedro", scrapeSaoPedro, upsertEvents),
    runScraper("culturaartistica", scrapeCulturaArtistica, upsertEvents),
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
