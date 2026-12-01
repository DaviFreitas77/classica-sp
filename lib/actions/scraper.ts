"use server";

/**
 * Server Action that proxies the scraper trigger.
 * Keeps CRON_SECRET server-side — never exposed to the browser.
 */
export async function runScraperAction(): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.CRON_SECRET;
  if (!secret) return { ok: false, error: "CRON_SECRET not configured" };

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  try {
    const res = await fetch(`${appUrl}/api/scrape`, {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}` },
    });
    const json = await res.json();
    return { ok: json.ok === true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "fetch error" };
  }
}
