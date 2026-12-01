-- ─── Deduplication constraint for scraper upserts ────────────────────────────
-- Required so that Supabase's onConflict("venue_id,start_at,title_pt") works.
-- Adds a unique index used as the natural key for scraped events.
alter table events
  add constraint events_venue_start_title_unique
  unique (venue_id, start_at, title_pt);
