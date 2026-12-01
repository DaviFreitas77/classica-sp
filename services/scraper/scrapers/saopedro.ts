/**
 * saopedro.ts — Scraper for Theatro São Pedro
 * Source: https://www.theatrosaopedro.org.br/espetaculos
 *
 * The Theatro São Pedro website renders its programme as static HTML.
 * Event cards are listed under the "Espetáculos" section.
 *
 * robots.txt: public espetáculos pages are crawlable.
 * Rate limiting: polite 1-second delay between page fetches.
 *
 * VENUE_ID must exist in the `venues` table. Set SAO_PEDRO_VENUE_ID in .env.
 */

import * as cheerio from "cheerio";
import type { ScrapedEvent } from "../lib/upsertEvents";

const BASE_URL = "https://www.theatrosaopedro.org.br";
const AGENDA_URL = `${BASE_URL}/espetaculos`;
const VENUE_ID = process.env.SAO_PEDRO_VENUE_ID ?? "";

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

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

function parseDate(raw: string): string | null {
  // Format: dd/mm/yyyy [HH:MM]
  const slashMatch = raw.match(
    /(\d{2})\/(\d{2})\/(\d{4})(?:\s+(\d{2}):(\d{2}))?/
  );
  if (slashMatch) {
    const [, day, month, year, hour = "20", minute = "00"] = slashMatch;
    return `${year}-${month}-${day}T${hour}:${minute}-03:00`;
  }

  const months: Record<string, string> = {
    janeiro: "01", fevereiro: "02", março: "03", abril: "04",
    maio: "05", junho: "06", julho: "07", agosto: "08",
    setembro: "09", outubro: "10", novembro: "11", dezembro: "12",
  };
  const brMatch = raw
    .toLowerCase()
    .match(/(\d{1,2})\s+de\s+(\w+)\s+de\s+(\d{4})(?:,?\s*(\d{1,2})h(\d{2})?)?/);
  if (brMatch) {
    const [, day, monthName, year, hour = "20", minute = "00"] = brMatch;
    const month = months[monthName];
    if (!month) return null;
    return `${year}-${month}-${day.padStart(2, "0")}T${hour.padStart(2, "0")}:${minute}-03:00`;
  }

  return null;
}

export async function scrapeSaoPedro(): Promise<ScrapedEvent[]> {
  if (!VENUE_ID) {
    console.warn("[saopedro] SAO_PEDRO_VENUE_ID not set — skipping scraper");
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
      console.error(`[saopedro] Failed to fetch page ${page}:`, err);
      break;
    }

    const $ = cheerio.load(html);

    const cards = $(
      ".espetaculo-item, .event-item, article.espetaculo, .show-card, .item-espetaculo"
    );

    if (cards.length === 0) break;

    cards.each((_, el) => {
      const $el = $(el);

      const title = $el.find("h2, h3, .titulo, .title").first().text().trim();
      if (!title) return;

      const rawDate = $el
        .find("time, .data, .date, .event-date")
        .first()
        .text()
        .trim();
      const start_at = parseDate(rawDate);
      if (!start_at) return;

      const relLink = $el.find("a[href]").first().attr("href") ?? "";
      const ticket_url = relLink.startsWith("http")
        ? relLink
        : relLink
        ? `${BASE_URL}${relLink}`
        : null;

      const rawImage =
        $el.find("img").first().attr("src") ??
        $el.find("img").first().attr("data-src") ??
        null;
      const image_url = rawImage
        ? rawImage.startsWith("http")
          ? rawImage
          : `${BASE_URL}${rawImage}`
        : null;

      const description_pt =
        $el.find(".descricao, .description, p").first().text().trim() || null;

      events.push({
        title_pt: title,
        description_pt,
        venue_id: VENUE_ID,
        start_at,
        image_url,
        ticket_url,
        source: "scraper",
      });
    });

    page++;
    await sleep(1000);
  }

  console.log(`[saopedro] Scraped ${events.length} events`);
  return events;
}
