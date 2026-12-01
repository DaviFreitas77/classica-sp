/**
 * osesp.ts — Scraper for Osesp / Sala São Paulo
 * Source: https://osesp.art.br/osesp/pt/concertos-ingressos
 */

import * as cheerio from "cheerio";
import type { ScrapedEvent } from "../lib/upsertEvents";

const BASE_URL = "https://osesp.art.br";
const AGENDA_URL = `${BASE_URL}/osesp/pt/concertos-ingressos`;
const VENUE_ID = process.env.OSESP_VENUE_ID ?? "";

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

function parseBrDate(rawDate: string, rawTime: string): string | null {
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
  const dateMatch = rawDate
    .toLowerCase()
    .match(/(\d{1,2})\s+de\s+([\p{L}]+)\s+de\s+(\d{4})/iu);
  if (!dateMatch) return null;

  const [, day, monthName, year] = dateMatch;
  const month = months[monthName];
  if (!month) return null;

  const timeMatch = rawTime.match(/(\d{1,2}):(\d{2})/);
  const hour = timeMatch?.[1] ?? "20";
  const minute = timeMatch?.[2] ?? "00";

  return `${year}-${month}-${day.padStart(2, "0")}T${hour.padStart(2, "0")}:${minute}:00-03:00`;
}

function parseStartAt(eventHref: string | undefined, cardText: string): string | null {
  if (eventHref) {
    const date = new URL(eventHref, BASE_URL).searchParams.get("date");
    if (date && !Number.isNaN(Date.parse(date))) {
      return new Date(date).toISOString();
    }
  }

  const date = cardText.match(/Data:\s*([^]*?)(?=Horário:|Duração:|Valor:|$)/i)?.[1];
  const time = cardText.match(/Horário:\s*([^\n]*)/i)?.[1] ?? "";
  return date ? parseBrDate(date, time) : null;
}

export async function scrapeOsesp(): Promise<ScrapedEvent[]> {
  if (!VENUE_ID) {
    console.warn("[osesp] OSESP_VENUE_ID not set — skipping scraper");
    return [];
  }

  const events: ScrapedEvent[] = [];
  let totalPages = 1;

  for (let page = 1; page <= totalPages; page++) {
    const url = new URL(AGENDA_URL);
    url.searchParams.set("pageconcerts", String(page));

    let html: string;
    try {
      html = await fetchPage(url.toString());
    } catch (error) {
      console.error(`[osesp] Failed to fetch page ${page}:`, error);
      break;
    }

    const $ = cheerio.load(html);
    const cards = $(".card").filter((_, element) => $(element).find("h3").length > 0);

    if (page === 1) {
      const pageCount = Number($("#totalPagesconcerts").attr("data-total"));
      if (Number.isInteger(pageCount) && pageCount > 0) {
        totalPages = pageCount;
      }
    }

    cards.each((_, element) => {
      const card = $(element);
      const titleLink = card.find("h3 a[href]").first();
      const title = titleLink.text().trim();
      if (!title) return;

      const start_at = parseStartAt(titleLink.attr("href"), card.text());
      if (!start_at) return;

      const ticketLink = card.find("a[href]").toArray().find((anchor) =>
        /ingresso|comprar/i.test($(anchor).text())
      );
      const rawImage =
        card.find("img").first().attr("src") ??
        card.find("img").first().attr("data-src");
      const description_pt = card.find("p").first().text().trim() || null;

      events.push({
        title_pt: title,
        description_pt,
        venue_id: VENUE_ID,
        start_at,
        image_url: rawImage ? new URL(rawImage, BASE_URL).toString() : null,
        ticket_url: ticketLink
          ? new URL($(ticketLink).attr("href")!, BASE_URL).toString()
          : null,
        source: "scraper",
      });
    });

    if (page < totalPages) await sleep(1000);
  }

  console.log(`[osesp] Scraped ${events.length} events`);
  return events;
}
