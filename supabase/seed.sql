-- ─── Seed: Venues ─────────────────────────────────────────────────────────────
insert into venues (id, name, address, city, website_url) values
  ('a1000000-0000-0000-0000-000000000001',
   'Sala São Paulo',
   'Praça Júlio Prestes, 16 - Campos Elíseos',
   'São Paulo',
   'https://www.osesp.art.br'),

  ('a1000000-0000-0000-0000-000000000002',
   'Teatro Municipal de São Paulo',
   'Praça Ramos de Azevedo, s/n - Centro',
   'São Paulo',
   'https://www.theatromunicipal.org.br'),

  ('a1000000-0000-0000-0000-000000000003',
   'Theatro São Pedro',
   'R. Barra Funda, 171 - Barra Funda',
   'São Paulo',
   'https://www.theatrosaopedro.org.br'),

  ('a1000000-0000-0000-0000-000000000004',
   'Sociedade de Cultura Artística',
   'R. Nestor Pestana, 196 - Consolação',
   'São Paulo',
   'https://www.culturaartistica.com.br');

-- ─── Seed: Events ─────────────────────────────────────────────────────────────
insert into events (title_pt, title_en, description_pt, description_en, venue_id, start_at, end_at, is_featured, source) values
  (
    'OSESP — Beethoven Sinfonia nº 9',
    'OSESP — Beethoven Symphony No. 9',
    'A Orquestra Sinfônica do Estado de São Paulo apresenta a monumental Nona Sinfonia de Beethoven, com coro e solistas convidados. Uma das obras mais celebradas da história da música.',
    'The São Paulo State Symphony Orchestra performs Beethoven''s monumental Ninth Symphony, with choir and guest soloists. One of the most celebrated works in the history of music.',
    'a1000000-0000-0000-0000-000000000001',
    (now() + interval '15 days')::timestamptz,
    (now() + interval '15 days' + interval '2 hours')::timestamptz,
    true,
    'manual'
  ),
  (
    'Teatro Municipal — Gala Lírica',
    'Teatro Municipal — Lyric Gala',
    'Uma noite especial com as mais belas árias da ópera italiana, interpretadas por cantores da Cia. de Ópera do Theatro Municipal.',
    'A special evening featuring the most beautiful arias from Italian opera, performed by singers from the Theatro Municipal Opera Company.',
    'a1000000-0000-0000-0000-000000000002',
    (now() + interval '20 days')::timestamptz,
    (now() + interval '20 days' + interval '2 hours 30 minutes')::timestamptz,
    true,
    'manual'
  ),
  (
    'Recital de Piano — São Pedro',
    'Piano Recital — São Pedro',
    'Recital solo com obras de Chopin, Schumann e Debussy. Uma tarde de poesia musical no histórico Theatro São Pedro.',
    'Solo recital featuring works by Chopin, Schumann and Debussy. An afternoon of musical poetry at the historic Theatro São Pedro.',
    'a1000000-0000-0000-0000-000000000003',
    (now() + interval '10 days')::timestamptz,
    (now() + interval '10 days' + interval '1 hour 30 minutes')::timestamptz,
    false,
    'manual'
  );
