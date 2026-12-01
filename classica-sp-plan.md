# Clássica SP — Plano de Desenvolvimento

## Visão Geral

Construir um site agregador de eventos de música clássica no estado de São Paulo, inspirado visualmente no Fever (feverup.com), com as seguintes características centrais:

- **Agregação automática** de eventos via scraping de sites parceiros (Osesp/Sala São Paulo, Teatro Municipal de SP, Theatro São Pedro, Cultura Artística)
- **Cadastro manual** de eventos por administradores
- **Área pública de sugestões** de eventos pelos visitantes/usuários
- **Contas de usuários** para favoritar e acompanhar eventos
- **Painel de administração** interno para moderar sugestões e gerenciar o conteúdo
- **Suporte a dois idiomas**: PT-BR e EN
- **Visual tipo Fever**: cards com imagens, seção de destaques editoriais, filtros básicos

### Stack Definida

| Camada | Tecnologia |
|---|---|
| Front-end | Next.js 14 (App Router) + Tailwind CSS |
| API | Next.js API Routes (Edge/Node runtime) |
| Banco de dados | PostgreSQL via Supabase |
| Autenticação | Supabase Auth |
| Storage de imagens | Supabase Storage |
| Scraping | Node.js + Cheerio/Puppeteer (serviço separado) |
| i18n | next-intl |
| Deploy MVP | Vercel (front + API) + Supabase (banco/auth/storage) |

---

## Sub-Tarefas

---

### 1. Scaffolding e Configuração Base do Projeto

**Status:** `[x] done`

**Intent**
Inicializar o repositório Next.js 14 com todas as dependências e configurações globais necessárias, garantindo que a estrutura de pastas reflita a arquitetura escolhida antes de qualquer feature ser desenvolvida.

**Expected Outcomes**
- Repositório Git inicializado com `.gitignore`, `README.md` e licença
- Projeto Next.js 14 (App Router) criado e rodando localmente
- Tailwind CSS configurado com tema customizado (paleta musical, tipografia serif para nomes de peças)
- next-intl instalado com mensagens base em `pt` e `en`
- Variáveis de ambiente documentadas em `.env.example`
- Conexão com Supabase testada (ping ao banco)

**Todo List**
1. `npx create-next-app@latest classica-sp --typescript --tailwind --app`
2. Instalar dependências: `next-intl`, `@supabase/supabase-js`, `@supabase/ssr`, `lucide-react`, `date-fns`
3. Criar estrutura de diretórios: `app/[locale]/`, `components/`, `lib/`, `services/scraper/`, `messages/pt.json`, `messages/en.json`
4. Configurar `tailwind.config.ts` com tema customizado (cores, fontes)
5. Configurar `next.config.ts` com plugin next-intl e rewrites de locale
6. Criar cliente Supabase em `lib/supabase/client.ts` e `lib/supabase/server.ts`
7. Documentar todas as variáveis de ambiente no `.env.example`
8. Validar que `npm run dev` sobe sem erros

**Relevant Context**
- Padrão de cliente Supabase para App Router: `@supabase/ssr` (cookieStore)
- Locale padrão: `pt`; fallback: `en`
- Tema de cores sugerido: fundo escuro (preto/grafite), dourado/âmbar como acento, tipografia serif (ex.: Playfair Display) para títulos

---

### 2. Schema do Banco de Dados (Supabase/PostgreSQL)

**Status:** `[x] done`

**Intent**
Definir e migrar todas as tabelas, enums e políticas de segurança (RLS) no Supabase para suportar eventos, usuários, sugestões e favoritos.

**Expected Outcomes**
- Migrations SQL versionadas em `supabase/migrations/`
- Tabelas criadas: `events`, `venues`, `event_suggestions`, `user_favorites`
- RLS habilitado em todas as tabelas com políticas corretas
- Seed inicial com 2–3 eventos de exemplo

**Todo List**
1. Criar migration `001_initial_schema.sql`:
   - `venues` (id, name, address, city, website_url, logo_url)
   - `events` (id, title_pt, title_en, description_pt, description_en, venue_id FK, start_at TIMESTAMPTZ, end_at TIMESTAMPTZ, image_url, ticket_url, is_featured BOOL, source ENUM(scraper,manual), created_at, updated_at)
   - `event_suggestions` (id, user_id FK nullable, title, description, venue_name, event_date, contact_email, status ENUM(pending,approved,rejected), created_at)
   - `user_favorites` (user_id FK, event_id FK, created_at) — PK composta
2. Habilitar RLS: `events` e `venues` leitura pública; `event_suggestions` inserção pública autenticada; `user_favorites` somente o próprio usuário
3. Criar índices em `events(start_at)`, `events(is_featured)`, `events(venue_id)`
4. Criar seed `supabase/seed.sql` com 2–3 eventos e 4 venues reais
5. Testar políticas RLS via Supabase Studio

**Relevant Context**
- `source` enum diferencia eventos vindos do scraper dos cadastrados manualmente pelo admin
- Campos `title_pt`/`title_en` e `description_pt`/`description_en` suportam o i18n sem tabela extra
- O painel admin não usa RLS (service role key no servidor)

---

### 3. Autenticação e Perfil de Usuário

**Status:** `[x] done`

**Intent**
Implementar fluxo completo de autenticação via Supabase Auth (e-mail/senha + OAuth Google), middleware de proteção de rotas e página de perfil do usuário.

**Expected Outcomes**
- Usuário consegue criar conta, fazer login/logout e resetar senha
- Login com Google funcionando
- Rotas `/[locale]/profile` e `/[locale]/admin/*` protegidas por middleware
- Usuário autenticado vê seus eventos favoritos na página de perfil

**Todo List**
1. Configurar Supabase Auth: habilitar provider Email e Google OAuth no dashboard
2. Criar `middleware.ts` com `updateSession` (supabase/ssr) + redirecionamento para `/login` em rotas protegidas
3. Criar páginas: `app/[locale]/login/page.tsx`, `app/[locale]/register/page.tsx`, `app/[locale]/reset-password/page.tsx`
4. Criar Server Actions em `lib/actions/auth.ts`: `signIn`, `signUp`, `signOut`, `resetPassword`
5. Criar componente `AuthProvider` (Context) para expor sessão ao client-side
6. Criar página `app/[locale]/profile/page.tsx` listando favoritos do usuário
7. Adicionar `role` custom claim via trigger `handle_new_user` no Supabase: campo `role` em `auth.users` metadata (`user` | `admin`)
8. Testar fluxo completo localmente

**Relevant Context**
- Administradores são identificados por `user_metadata.role === 'admin'` — setar manualmente no Supabase Studio para o MVP
- O middleware verifica JWT via `supabase/ssr` sem chamada extra ao banco

---

### 4. Scraper de Eventos (Serviço Separado)

**Status:** `[ ] pending`

**Intent**
Criar scrapers para as 4 fontes prioritárias (Osesp/Sala São Paulo, Teatro Municipal, Theatro São Pedro, Cultura Artística) que extraem eventos e os upsert na tabela `events`.

**Expected Outcomes**
- Pasta `services/scraper/` com um arquivo de scraper por fonte
- Runner `services/scraper/index.ts` que executa todos os scrapers em sequência
- Eventos extraídos corretamente inseridos/atualizados no banco via Supabase service key
- Script npm `scrape` para execução manual e futura integração com cron

**Todo List**
1. Criar `services/scraper/package.json` com deps: `cheerio`, `node-fetch`, `puppeteer-core` (ou `playwright`), `@supabase/supabase-js`
2. Implementar `scrapers/osesp.ts` — inspecionar DOM de `osesp.org.br/agenda` e extrair: título, data/hora, local, link de ingresso, imagem
3. Implementar `scrapers/municipal.ts` — `theatromunicipal.org.br`
4. Implementar `scrapers/saopedro.ts` — `theatrosaopedro.org.br`
5. Implementar `scrapers/culturaartistica.ts` — `culturaartistica.com.br`
6. Criar `lib/upsertEvents.ts`: upsert baseado em `(venue_id, start_at, title_pt)` para evitar duplicatas
7. Criar `index.ts` runner que chama todos os scrapers e faz log de sucesso/erro por fonte
8. Adicionar script `"scrape": "ts-node services/scraper/index.ts"` no `package.json`
9. Documentar no README como agendar o scraper (ex.: GitHub Actions cron ou Vercel Cron Jobs)

**Relevant Context**
- Usar Cheerio (HTML estático) como padrão; recorrer a Puppeteer apenas para sites com renderização JS
- Verificar antes de implementar se cada site bloqueia bots (robots.txt, rate limiting)
- O campo `source` deve ser setado como `'scraper'` em todos os eventos extraídos
- Vercel Cron Jobs (hobby plan: 1 req/dia) pode acionar um endpoint `POST /api/scrape` protegido por secret header

---

### 5. API de Eventos (Next.js API Routes)

**Status:** `[ ] pending`

**Intent**
Criar os endpoints REST necessários para listagem, detalhe, busca e filtros de eventos, além de endpoints para sugestões e favoritos.

**Expected Outcomes**
- `GET /api/events` — lista paginada com filtros: `venue`, `date_from`, `date_to`, `featured`
- `GET /api/events/[id]` — detalhe de um evento
- `POST /api/suggestions` — submit de sugestão pública
- `POST /api/favorites` / `DELETE /api/favorites` — add/remove favorito (autenticado)
- `GET /api/user/favorites` — lista de favoritos do usuário autenticado
- `POST /api/scrape` — aciona scraper via cron (protegido por `CRON_SECRET` header)

**Todo List**
1. Criar `app/api/events/route.ts` com query builder Supabase + parâmetros de filtro/paginação
2. Criar `app/api/events/[id]/route.ts`
3. Criar `app/api/suggestions/route.ts` com validação de input (zod)
4. Criar `app/api/favorites/route.ts` (POST + DELETE) — verificar sessão no server
5. Criar `app/api/user/favorites/route.ts` (GET) — retorna favoritos do usuário
6. Criar `app/api/scrape/route.ts` que valida header `x-cron-secret` e executa o runner de scrapers
7. Adicionar tratamento de erros padronizado e tipos TypeScript para os response bodies

**Relevant Context**
- Usar Supabase server client (service role) apenas nos endpoints do admin e cron
- Usar Supabase server client (anon key + RLS) nos endpoints públicos e de usuário
- Validação de schema com `zod` para todos os POST endpoints

---

### 6. Front-End — Páginas Públicas e Visual Fever

**Status:** `[ ] pending`

**Intent**
Implementar as páginas públicas do site com visual inspirado no Fever: hero com destaque editorial, grid de cards de eventos, página de detalhe e filtros.

**Expected Outcomes**
- Página inicial com seção Hero (banner de destaque) + grid de cards de eventos
- Cards com: imagem, título, local, data formatada, badge de destaque
- Página de detalhe `/events/[id]` com informações completas + botão de ingresso externo
- Filtros laterais/superiores: por local (venue), por data, por destaque
- Calendário mensal de eventos
- Layout responsivo (mobile-first)
- Textos em PT-BR e EN via next-intl

**Todo List**
1. Criar componente `EventCard` com imagem (next/image), título, venue, data, badge
2. Criar componente `HeroSection` para evento(s) em destaque editorial com imagem de fundo
3. Criar componente `EventGrid` com CSS Grid responsivo
4. Criar componente `FilterBar` com selects de venue e date-range picker
5. Criar `app/[locale]/page.tsx` (home) consumindo `GET /api/events?featured=true` + listagem geral
6. Criar `app/[locale]/events/[id]/page.tsx` com SSR (generateMetadata para SEO)
7. Criar `app/[locale]/events/page.tsx` com listagem completa + filtros
8. Criar componente `CalendarView` usando `date-fns` para renderizar eventos por mês
9. Adicionar botão "Favoritar" em EventCard e na página de detalhe (autenticado)
10. Adicionar traduções base em `messages/pt.json` e `messages/en.json`
11. Configurar `next/image` domains para as fontes de imagem dos scrapers

**Relevant Context**
- Inspiração visual: fundo escuro, cards com imagem grande, tipografia serif nos títulos de eventos
- next-intl: usar `useTranslations` em Client Components; `getTranslations` em Server Components
- Favoritar requer sessão; mostrar modal de login se usuário não autenticado tentar favoritar

---

### 7. Área de Sugestão de Eventos (Pública)

**Status:** `[ ] pending`

**Intent**
Implementar a página e formulário público onde qualquer pessoa pode sugerir um evento para ser avaliado pela moderação.

**Expected Outcomes**
- Página `/[locale]/suggest` com formulário validado client-side e server-side
- Campos: título, descrição, nome do local, data esperada, URL do evento (opcional), e-mail de contato
- Feedback visual de sucesso/erro após envio
- Sugestão salva na tabela `event_suggestions` com status `pending`
- E-mail de confirmação enviado ao sugestor (via Supabase/Resend)

**Todo List**
1. Criar `app/[locale]/suggest/page.tsx` com formulário React Hook Form + zod
2. Criar Server Action `lib/actions/suggestions.ts` que chama `POST /api/suggestions`
3. Adicionar feedback de toast (sucesso/erro) usando biblioteca leve (ex.: `sonner`)
4. Integrar envio de e-mail de confirmação via Resend (ou Supabase Edge Function)
5. Adicionar link para a página de sugestão no header/footer do site

**Relevant Context**
- O formulário deve funcionar sem autenticação (sugestões anônimas aceitas)
- Resend tem tier gratuito generoso para transactional email; alternativa: Supabase Edge Function + nodemailer

---

### 8. Painel de Administração

**Status:** `[ ] pending`

**Intent**
Criar área restrita `/admin` para que administradores possam gerenciar eventos (criar, editar, publicar, despublicar), moderar sugestões e marcar destaques editoriais.

**Expected Outcomes**
- Rota `/[locale]/admin` protegida por middleware (somente role `admin`)
- Dashboard com contagem: total de eventos, sugestões pendentes, últimos eventos adicionados
- CRUD completo de eventos (criar/editar/excluir)
- Lista de sugestões com ações: aprovar (converte em evento), rejeitar
- Toggle de destaque editorial em qualquer evento
- Upload de imagem para eventos manuais (Supabase Storage)

**Todo List**
1. Criar layout `app/[locale]/admin/layout.tsx` com verificação de role no servidor
2. Criar `app/[locale]/admin/page.tsx` — dashboard de métricas básicas
3. Criar `app/[locale]/admin/events/page.tsx` — listagem de eventos com ações
4. Criar `app/[locale]/admin/events/new/page.tsx` e `/[id]/edit/page.tsx` — formulário de evento
5. Implementar Server Actions `lib/actions/admin.ts`: `createEvent`, `updateEvent`, `deleteEvent`, `toggleFeatured`
6. Criar `app/[locale]/admin/suggestions/page.tsx` — lista de sugestões pendentes
7. Implementar ação `approveSuggestion` que cria um evento a partir da sugestão e muda status para `approved`
8. Implementar upload de imagem via `@supabase/storage-js` no formulário de evento
9. Adicionar botão "Executar scraper agora" que chama `POST /api/scrape`

**Relevant Context**
- O admin layout verifica `user_metadata.role === 'admin'`; redireciona para `/` se não for
- Usar Server Actions (não fetch client-side) para todas as mutações do admin
- Supabase Storage bucket `event-images` com política de upload restrita ao service role

---

### 9. SEO, Performance e Deploy

**Status:** `[ ] pending`

**Intent**
Garantir que o site seja descobrível por mecanismos de busca, tenha boa performance e esteja implantado no ambiente de produção (Vercel + Supabase).

**Expected Outcomes**
- `generateMetadata` em todas as páginas com Open Graph e Twitter Card
- `sitemap.xml` dinâmico gerado via Next.js
- `robots.txt` configurado
- Imagens com `next/image` otimizadas (lazy load, blur placeholder)
- Deploy em produção na Vercel com variáveis de ambiente configuradas
- Pipeline CI básico (GitHub Actions): lint + typecheck em cada PR

**Todo List**
1. Implementar `generateMetadata` nas páginas de detalhe de evento (título, descrição, og:image)
2. Criar `app/sitemap.ts` que busca todos os eventos e gera URLs dinamicamente
3. Criar `app/robots.ts`
4. Configurar domínio customizado na Vercel (quando disponível)
5. Criar `.github/workflows/ci.yml` com steps: `npm ci`, `npm run lint`, `npm run typecheck`
6. Configurar todas as `NEXT_PUBLIC_*` e variáveis privadas no dashboard da Vercel
7. Validar Core Web Vitals com Lighthouse após deploy

**Relevant Context**
- Vercel detecta Next.js automaticamente; basta conectar o repositório GitHub
- Supabase projeto de produção deve ter Row Level Security revisada antes do deploy
- Vercel Cron Job para o scraper: configurar em `vercel.json` apontando para `POST /api/scrape`

---

## Arquitetura de Alto Nível

```
┌─────────────────────────────────────────────────────┐
│                      Vercel                          │
│  ┌─────────────────────────────────────────────┐    │
│  │          Next.js 14 (App Router)             │    │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  │    │
│  │  │  Public  │  │  Admin   │  │   API    │  │    │
│  │  │  Pages   │  │  Panel   │  │  Routes  │  │    │
│  │  └──────────┘  └──────────┘  └──────────┘  │    │
│  └─────────────────────────────────────────────┘    │
│         │                              │             │
│  Vercel Cron ──► POST /api/scrape      │             │
└─────────────────────────────────────────────────────┘
          │                              │
          ▼                              ▼
┌──────────────────┐          ┌──────────────────────┐
│  Supabase        │          │  External Sites       │
│  - PostgreSQL    │◄─────────│  (Osesp, Municipal,  │
│  - Auth          │  upsert  │   São Pedro,          │
│  - Storage       │          │   Cultura Artística)  │
└──────────────────┘          └──────────────────────┘
```

## Dependências entre Sub-Tarefas

```
1 (Scaffolding)
   └── 2 (Schema DB)
        ├── 3 (Autenticação)
        │    ├── 6 (Front-end Público)
        │    └── 8 (Admin)
        ├── 4 (Scraper)
        └── 5 (API Routes)
             ├── 6 (Front-end Público)
             └── 8 (Admin)
7 (Sugestões) ── depende de 5 e 6
9 (SEO/Deploy) ── depende de todas as anteriores
```
