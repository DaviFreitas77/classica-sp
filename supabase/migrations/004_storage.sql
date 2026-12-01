-- ─── Supabase Storage — event-images bucket ─────────────────────────────────
-- Creates the bucket and restricts public uploads to service role only.
-- Public read is allowed so images can be served in <img> tags.

insert into storage.buckets (id, name, public)
values ('event-images', 'event-images', true)
on conflict (id) do nothing;

-- Allow public read of any object in the bucket
create policy "event_images_public_read"
  on storage.objects for select
  using (bucket_id = 'event-images');

-- Only the service role (bypasses RLS) can insert/update/delete objects.
-- No explicit policy needed — service role bypasses RLS by default.
