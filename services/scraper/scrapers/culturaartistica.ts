/**
 * culturaartistica.ts — Scraper for Cultura Artística
 * Source: https://culturaartistica.org/eventos/
 */

import * as cheerio from "cheerio";
import type { ScrapedEvent } from "../lib/upsertEvents";

const BASE_URL = "https://culturaartistica.org";
const AGENDA_URL = `${BASE_URL}/eventos/`;
const VENUE_ID = process.env.CULTURA_VENUE_ID ?? "";
const MAX_PAGES = 5;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchPage(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "ClassicaSP/1.0 (+https://classicasp.com.br)",
      Accept: "text/html,application/xhtml+xml",
    },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} fetching ${url}`);
  }
  return response.text();
}

function parseDate(raw: string): string | null {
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
  const match = raw.match(
    /(\d{1,2})\s+de\s+([\p{L}]+)(?:\s+(?:de\s+)?(\d{4}))?/iu
  );
  if (!match) return null;

  const [, dayText, monthName, explicitYear] = match;
  const monthText = months[monthName.toLowerCase()];
  if (!monthText) return null;

  const day = Number(dayText);
  const month = Number(monthText);
  const timeMatch = raw.match(/(\d{1,2})h(\d{2})?/i);
  const hour = Number(timeMatch?.[1] ?? 20);
  const minute = Number(timeMatch?.[2] ?? 0);

  const nowParts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "numeric",
    day: "numeric",
  })
    .formatToParts(new Date())
    .reduce<Record<string, number>>((parts, part) => {
      if (part.type !== "literal") parts[part.type] = Number(part.value);
      return parts;
    }, {});

  let year = Number(explicitYear ?? nowParts.year);
  if (
    !explicitYear &&
    (month < nowParts.month ||
      (month === nowParts.month && day < nowParts.day))
  ) {
    year += 1;
  }

  const date = new Date(Date.UTC(year, month - 1, day, hour, minute));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day ||
    hour > 23 ||
    minute > 59
  ) {
    return null;
  }

  return `${year}-${monthText}-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00-03:00`;
}

export async function scrapeCulturaArtistica(): Promise<ScrapedEvent[]> {
  if (!VENUE_ID) {
    console.warn(
      "[culturaartistica] CULTURA_VENUE_ID not set — skipping scraper"
    );
    return [];
  }

  const events: ScrapedEvent[] = [];
  const visitedPages = new Set<string>();
  let pageUrl: string | null = AGENDA_URL;

  for (let page = 1; page <= MAX_PAGES && pageUrl; page++) {
    const currentUrl: string = pageUrl;
    visitedPages.add(currentUrl);

    let html: string;
    try {
      html = await fetchPage(currentUrl);
    } catch (error) {
      console.error(`[culturaartistica] Failed to fetch page ${page}:`, error);
      break;
    }

    const $ = cheerio.load(html);
    const cards = $(".type-tribe_events");
    if (cards.length === 0) break;

    cards.each((_, element) => {
      const card = $(element);
      const titleLink = card.find(".tribe-events-list-event-title a[href]").first();
      const title = titleLink.text().trim();
      const eventUrl = titleLink.attr("href");
      if (!title || !eventUrl) return;

      const rawDate = card.find(".tribe-event-date-start").first().text().trim();
      const start_at = parseDate(rawDate);
      if (!start_at) return;

      const directTicketLink = card.find("a[href]").toArray().find((anchor) => {
        const text = $(anchor).text().trim();
        const href = $(anchor).attr("href") ?? "";
        return /comprar|ingresso/i.test(text) && href !== eventUrl;
      });
      const rawImage =
        card.find(".tribe-events-event-image img").first().attr("src") ??
        card.find(".tribe-events-event-image img").first().attr("data-src");
      const description_pt =
        card
          .find(".tribe-events-list-event-description, .entry-summary")
          .first()
          .text()
          .trim() || null;

      events.push({
        title_pt: title,
        description_pt,
        venue_id: VENUE_ID,
        start_at,
        image_url: rawImage ? new URL(rawImage, BASE_URL).toString() : null,
        ticket_url: directTicketLink
          ? new URL($(directTicketLink).attr("href")!, BASE_URL).toString()
          : new URL(eventUrl, BASE_URL).toString(),
        source: "scraper",
      });
    });

    const nextHref = $('a[rel="next"]').first().attr("href");
    pageUrl = nextHref ? new URL(nextHref, currentUrl).toString() : null;
    if (pageUrl && visitedPages.has(pageUrl)) pageUrl = null;
    if (pageUrl && page < MAX_PAGES) await sleep(1000);
  }

  console.log(`[culturaartistica] Scraped ${events.length} events`);
  return events;
}
