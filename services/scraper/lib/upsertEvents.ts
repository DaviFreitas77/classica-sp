/**
 * upsertEvents.ts
 * Upserts a batch of scraped events into the Supabase `events` table.
 * Deduplication key: (venue_id, start_at, title_pt)
 *
 * Uses the service role key so it bypasses RLS.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../../../lib/supabase/database.types";

let supabaseClient: SupabaseClient<Database> | undefined;

function getSupabaseClient() {
  if (supabaseClient) return supabaseClient;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY env vars"
    );
  }

  supabaseClient = createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });
  return supabaseClient;
}

export interface ScrapedEvent {
  title_pt: string;
  description_pt?: string | null;
  venue_id: string;
  start_at: string; // ISO 8601
  end_at?: string | null;
  image_url?: string | null;
  ticket_url?: string | null;
  source: "scraper";
}

/**
 * Upserts events based on the composite natural key (venue_id, start_at, title_pt).
 * On conflict it updates mutable fields (image_url, ticket_url, description_pt, end_at).
 *
 * @returns number of rows processed
 */
export async function upsertEvents(events: ScrapedEvent[]): Promise<number> {
  const supabase = getSupabaseClient();
  if (events.length === 0) return 0;

  const rows = events.map((e) => ({
    title_pt: e.title_pt,
    description_pt: e.description_pt ?? null,
    venue_id: e.venue_id,
    start_at: e.start_at,
    end_at: e.end_at ?? null,
    image_url: e.image_url ?? null,
    ticket_url: e.ticket_url ?? null,
    is_featured: false,
    source: "scraper" as const,
  }));

  const { error } = await supabase
    .from("events")
    .upsert(rows, {
      onConflict: "venue_id,start_at,title_pt",
      ignoreDuplicates: false,
    });

  if (error) {
    throw new Error(`Supabase upsert error: ${error.message}`);
  }

  return rows.length;
}
