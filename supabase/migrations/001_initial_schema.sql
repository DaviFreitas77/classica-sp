-- ─── Extensions ───────────────────────────────────────────────────────────────
create extension if not exists "pgcrypto";

-- ─── Enums ────────────────────────────────────────────────────────────────────
create type event_source as enum ('scraper', 'manual');
create type suggestion_status as enum ('pending', 'approved', 'rejected');

-- ─── venues ───────────────────────────────────────────────────────────────────
create table venues (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  address     text,
  city        text not null default 'São Paulo',
  website_url text,
  logo_url    text,
  created_at  timestamptz not null default now()
);

-- ─── events ───────────────────────────────────────────────────────────────────
create table events (
  id              uuid primary key default gen_random_uuid(),
  title_pt        text not null,
  title_en        text,
  description_pt  text,
  description_en  text,
  venue_id        uuid not null references venues(id) on delete restrict,
  start_at        timestamptz not null,
  end_at          timestamptz,
  image_url       text,
  ticket_url      text,
  is_featured     boolean not null default false,
  source          event_source not null default 'manual',
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- auto-update updated_at
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger events_updated_at
  before update on events
  for each row execute function set_updated_at();

-- ─── event_suggestions ────────────────────────────────────────────────────────
create table event_suggestions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete set null,
  title         text not null,
  description   text,
  venue_name    text not null,
  event_date    date,
  event_url     text,
  contact_email text not null,
  status        suggestion_status not null default 'pending',
  created_at    timestamptz not null default now()
);

-- ─── user_favorites ───────────────────────────────────────────────────────────
create table user_favorites (
  user_id    uuid not null references auth.users(id) on delete cascade,
  event_id   uuid not null references events(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, event_id)
);

-- ─── Indexes ──────────────────────────────────────────────────────────────────
create index events_start_at_idx    on events(start_at);
create index events_is_featured_idx on events(is_featured) where is_featured = true;
create index events_venue_id_idx    on events(venue_id);
create index events_source_idx      on events(source);
create index suggestions_status_idx on event_suggestions(status);
create index favorites_user_id_idx  on user_favorites(user_id);
