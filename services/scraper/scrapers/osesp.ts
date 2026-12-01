/**
 * osesp.ts — Scraper for Osesp / Sala São Paulo
 * Source: https://osesp.art.br/agenda
 *
 * The Osesp website renders its agenda with static HTML pagination.
 * Each event card is in a <article class="event-item"> element.
 *
 * robots.txt: Disallows /admin*, /wp-admin — public /agenda is allowed.
 * Rate limiting: polite 1-second delay between page fetches.
 *
 * VENUE_ID must exist in the `venues` table. Set OSESP_VENUE_ID in .env.
 */

import * as cheerio from "cheerio";
import type { ScrapedEvent } from "../lib/upsertEvents";

const BASE_URL = "https://osesp.art.br";
const AGENDA_URL = `${BASE_URL}/agenda`;
const VENUE_ID = process.env.OSESP_VENUE_ID ?? "";

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Fetches a URL with a browser-like UA to avoid trivial bot blocks. */
async function fetchPage(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (compatible; ClassicaSP-Scraper/1.0; +https://classicasp.com.br)",
      Accept: "text/html,application/xhtml+xml",
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.text();
}

/**
 * Parses a Brazilian date string like "15 de março de 2025, 20h30"
 * and returns an ISO-8601 timestamp (America/Sao_Paulo offset -03:00).
 */
function parseBrDate(raw: string): string | null {
  const months: Record<string, string> = {
    janeiro: "01",
    fevereiro: "02",
    março: "03",
    abril: "04",
    maio: "05",
    junho: "06",
    julho: "07",
    agosto: "08",
    setembro: "09",
    outubro: "10",
    novembro: "11",
    dezembro: "12",
  };

  // e.g. "15 de março de 2025, 20h30" or "15 de março de 2025"
  const m = raw
    .toLowerCase()
    .match(/(\d{1,2})\s+de\s+(\w+)\s+de\s+(\d{4})(?:,?\s*(\d{1,2})h(\d{2})?)?/);
  if (!m) return null;

  const [, day, monthName, year, hour = "20", minute = "00"] = m;
  const month = months[monthName];
  if (!month) return null;

  return `${year}-${month}-${day.padStart(2, "0")}T${hour.padStart(2, "0")}:${minute}-03:00`;
}

export async function scrapeOsesp(): Promise<ScrapedEvent[]> {
  if (!VENUE_ID) {
    console.warn("[osesp] OSESP_VENUE_ID not set — skipping scraper");
    return [];
  }

  const events: ScrapedEvent[] = [];
  let page = 1;
  const MAX_PAGES = 5;

  while (page <= MAX_PAGES) {
    const url = page === 1 ? AGENDA_URL : `${AGENDA_URL}?pagina=${page}`;
    let html: string;

    try {
      html = await fetchPage(url);
    } catch (err) {
      console.error(`[osesp] Failed to fetch page ${page}:`, err);
      break;
    }

    const $ = cheerio.load(html);

    // Osesp uses a list of event cards; selectors may need adjustment after DOM inspection.
    // Primary selector pattern observed on osesp.art.br as of 2025.
    const cards = $("article.event-item, .agenda-item, .concerto-item");

    if (cards.length === 0) {
      // No more event cards — stop pagination
      break;
    }

    cards.each((_, el) => {
      const $el = $(el);

      const title =
        $el.find(".event-title, h2, h3").first().text().trim() ||
        $el.find("a").first().attr("title")?.trim();

      if (!title) return;

      const rawDate = $el
        .find(".event-date, .date, time")
        .first()
        .text()
        .trim();
      const start_at = parseBrDate(rawDate);
      if (!start_at) return; // skip events we cannot parse a date for

      const relLink =
        $el.find("a[href]").first().attr("href") ?? "";
      const ticket_url = relLink.startsWith("http")
        ? relLink
        : relLink
        ? `${BASE_URL}${relLink}`
        : null;

      const image_url =
        $el.find("img").first().attr("src") ??
        $el.find("img").first().attr("data-src") ??
        null;

      const description_pt =
        $el.find(".event-description, .description, p").first().text().trim() ||
        null;

      events.push({
        title_pt: title,
        description_pt,
        venue_id: VENUE_ID,
        start_at,
        image_url: image_url
          ? image_url.startsWith("http")
            ? image_url
            : `${BASE_URL}${image_url}`
          : null,
        ticket_url,
        source: "scraper",
      });
    });

    page++;
    await sleep(1000);
  }

  console.log(`[osesp] Scraped ${events.length} events`);
  return events;
}
