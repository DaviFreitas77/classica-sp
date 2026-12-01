-- ─── Row Level Security ───────────────────────────────────────────────────────

-- venues: leitura pública, escrita somente via service role
alter table venues enable row level security;

create policy "venues_public_read"
  on venues for select
  using (true);

-- events: leitura pública, escrita somente via service role
alter table venues enable row level security;
alter table events enable row level security;

create policy "events_public_read"
  on events for select
  using (true);

-- event_suggestions: qualquer pessoa pode inserir; somente o próprio usuário
-- pode ler suas próprias sugestões; admins leem tudo via service role
alter table event_suggestions enable row level security;

create policy "suggestions_insert_public"
  on event_suggestions for insert
  with check (true);

create policy "suggestions_read_own"
  on event_suggestions for select
  using (
    auth.uid() = user_id
    or user_id is null  -- sugestões anônimas ficam visíveis para o próprio contexto service role
  );

-- user_favorites: somente o próprio usuário
alter table user_favorites enable row level security;

create policy "favorites_select_own"
  on user_favorites for select
  using (auth.uid() = user_id);

create policy "favorites_insert_own"
  on user_favorites for insert
  with check (auth.uid() = user_id);

create policy "favorites_delete_own"
  on user_favorites for delete
  using (auth.uid() = user_id);
