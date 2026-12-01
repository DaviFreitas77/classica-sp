# Clássica SP

> Agregador de eventos de música clássica no estado de São Paulo.

Inspirado no [Fever](https://feverup.com), o Clássica SP centraliza concertos, recitais e óperas dos principais palcos de SP em um único lugar — com scraping automático, sugestões do público, painel de administração e uma experiência visual elegante em fundo escuro.

---

## Sumário

- [Stack](#stack)
- [Pré-requisitos](#pré-requisitos)
- [Configuração Local](#configuração-local)
- [Scripts disponíveis](#scripts-disponíveis)
- [Estrutura de Pastas](#estrutura-de-pastas)
- [Banco de Dados](#banco-de-dados)
- [Autenticação](#autenticação)
- [Scraper](#scraper)
- [Painel de Administração](#painel-de-administração)
- [Internacionalização (i18n)](#internacionalização-i18n)
- [API REST](#api-rest)
- [Design System](#design-system)
- [Deploy (Vercel)](#deploy-vercel)
- [CI/CD](#cicd)
- [Fontes de Eventos](#fontes-de-eventos)
- [Contribuindo](#contribuindo)
- [Licença](#licença)

---

## Stack

| Camada | Tecnologia | Versão |
|---|---|---|
| Framework | Next.js (App Router) | 16.x |
| UI | Tailwind CSS v4 | 4.x |
| Banco | PostgreSQL via Supabase | — |
| Autenticação | Supabase Auth | — |
| Storage | Supabase Storage | — |
| Scraping | Cheerio + Node.js | — |
| Validação | Zod | v4 |
| Formulários | React Hook Form | v7 |
| i18n | next-intl | v4 |
| E-mail | Resend | — |
| Toasts | Sonner | v2 |
| Deploy | Vercel | — |
| Tipagem | TypeScript | v5 |

---

## Pré-requisitos

- **Node.js ≥ 20** (recomendado: LTS)
- **npm ≥ 10**
- Conta no **[Supabase](https://supabase.com)** (plano Free funciona)
- Conta no **[Resend](https://resend.com)** para e-mails transacionais (plano gratuito)
- *(Opcional)* **Supabase CLI** para aplicar migrations localmente

---

## Configuração Local

### 1. Clone o repositório

```bash
git clone https://github.com/seu-usuario/classica-sp.git
cd classica-sp
```

### 2. Instale as dependências

```bash
npm install
```

### 3. Configure as variáveis de ambiente

```bash
cp .env.example .env.local
```

Abra `.env.local` e preencha cada variável:

| Variável | Onde encontrar | Obrigatória |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | ✅ |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API | ✅ |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API | ✅ |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` em dev | ✅ |
| `CRON_SECRET` | `openssl rand -hex 32` | ✅ |
| `RESEND_API_KEY` | [resend.com/api-keys](https://resend.com/api-keys) | para e-mails |
| `RESEND_FROM_EMAIL` | Domínio verificado no Resend | para e-mails |
| `OSESP_VENUE_ID` | UUID na tabela `venues` | para scraper |
| `MUNICIPAL_VENUE_ID` | UUID na tabela `venues` | para scraper |
| `SAO_PEDRO_VENUE_ID` | UUID na tabela `venues` | para scraper |
| `CULTURA_VENUE_ID` | UUID na tabela `venues` | para scraper |

> ⚠️ **Nunca** exponha `SUPABASE_SERVICE_ROLE_KEY` no browser. Ela é usada apenas em Server Actions e API Routes.

### 4. Aplique as migrations do banco

```bash
# Instale o Supabase CLI (se ainda não tiver)
npm install -g supabase

# Autentique-se
supabase login

# Vincule ao projeto (substitua <project-id> pelo ID no dashboard Supabase)
supabase link --project-ref <project-id>

# Aplique todas as migrations em ordem
supabase db push
```

As migrations estão em `supabase/migrations/` e devem ser aplicadas nesta ordem:

| Arquivo | O que cria |
|---|---|
| `001_initial_schema.sql` | Tabelas: `venues`, `events`, `event_suggestions`, `user_favorites` |
| `002_rls_policies.sql` | Políticas de Row Level Security |
| `003_events_upsert_constraint.sql` | Constraint única `(venue_id, start_at, title_pt)` para o scraper |
| `004_storage.sql` | Bucket `event-images` no Supabase Storage |

### 5. Cadastre os venues no banco

Após as migrations, insira os 4 venues principais no painel Supabase (Table Editor → `venues`) ou via SQL:

```sql
insert into venues (name, address, city, website_url) values
  ('Osesp / Sala São Paulo',   'Praça Júlio Prestes, 16 — Campos Elíseos', 'São Paulo', 'https://osesp.art.br'),
  ('Teatro Municipal de SP',   'Praça Ramos de Azevedo, s/n — República',   'São Paulo', 'https://theatromunicipal.org.br'),
  ('Theatro São Pedro',        'Rua Barra Funda, 171 — Barra Funda',        'São Paulo', 'https://theatrosaopedro.org.br'),
  ('Cultura Artística',        'Rua Nestor Pestana, 196 — Consolação',      'São Paulo', 'https://culturaartistica.com.br');
```

Depois copie os UUIDs gerados para o `.env.local`:

```bash
# No painel Supabase, SQL Editor:
select id, name from venues order by name;
```

### 6. Crie o arquivo de imagem OG padrão

Coloque uma imagem 1200×630 px em `public/og-default.png` — ela é usada como fallback Open Graph em páginas sem imagem de evento.

### 7. Inicie o servidor de desenvolvimento

```bash
npm run dev
```

Acesse: **[http://localhost:3000](http://localhost:3000)**

> O Next.js redireciona automaticamente `/` → `/pt` (locale padrão configurado em `i18n/routing.ts`).

---

## Scripts disponíveis

```bash
npm run dev          # Servidor de desenvolvimento com hot reload
npm run build        # Build de produção
npm run start        # Servidor de produção (após build)
npm run lint         # ESLint em todos os arquivos
npm run typecheck    # TypeScript sem emitir arquivos (tsc --noEmit)
npm run scrape       # Executa todos os scrapers manualmente
```

---

## Estrutura de Pastas

```
classica-sp/
├── app/
│   ├── layout.tsx                   # Root layout: metadataBase, OG padrão
│   ├── robots.ts                    # /robots.txt dinâmico
│   ├── sitemap.ts                   # /sitemap.xml dinâmico (eventos + páginas estáticas)
│   ├── [locale]/                    # Todas as páginas com suporte PT-BR / EN
│   │   ├── layout.tsx               # Layout por locale: Header, Footer, Toaster
│   │   ├── page.tsx                 # Home: Hero destaque + grade "Próximos Eventos"
│   │   ├── events/
│   │   │   ├── page.tsx             # Listagem com filtros + calendário lateral
│   │   │   └── [id]/page.tsx        # Detalhe do evento (SSR + generateMetadata)
│   │   ├── suggest/
│   │   │   ├── page.tsx             # Wrapper servidor (generateMetadata)
│   │   │   └── _SuggestPage.tsx     # Formulário cliente (React Hook Form)
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   ├── reset-password/page.tsx
│   │   ├── profile/page.tsx         # Favoritos do usuário
│   │   └── admin/                   # Painel de administração (role: admin)
│   │       ├── layout.tsx           # Guard de role + sidebar
│   │       ├── page.tsx             # Dashboard com métricas
│   │       ├── events/
│   │       │   ├── page.tsx         # Lista de eventos com ações inline
│   │       │   ├── new/page.tsx     # Formulário criar evento
│   │       │   └── [id]/edit/page.tsx
│   │       └── suggestions/
│   │           └── page.tsx         # Sugestões pendentes / aprovadas / rejeitadas
│   └── api/
│       ├── auth/callback/route.ts   # Callback OAuth Supabase
│       ├── events/route.ts          # GET /api/events (lista paginada + filtros)
│       ├── events/[id]/route.ts     # GET /api/events/:id
│       ├── suggestions/route.ts     # POST /api/suggestions
│       ├── favorites/route.ts       # POST + DELETE /api/favorites
│       ├── user/favorites/route.ts  # GET /api/user/favorites
│       └── scrape/route.ts          # POST /api/scrape (protegido por CRON_SECRET)
│
├── components/
│   ├── ui/
│   │   ├── Button.tsx               # Variantes: primary, secondary, ghost, danger
│   │   └── Input.tsx                # Input com label e mensagem de erro
│   ├── layout/
│   │   ├── Header.tsx               # Nav responsivo, links de auth, language switcher
│   │   ├── Footer.tsx
│   │   └── LanguageSwitcher.tsx
│   ├── events/
│   │   ├── EventCard.tsx            # Card dark-style com imagem, venue, data, badge
│   │   ├── EventGrid.tsx            # CSS Grid 1→2→3→4 colunas
│   │   ├── HeroSection.tsx          # Banner editorial full-width com gradiente
│   │   ├── FilterBar.tsx            # Filtros de venue, data, destaque (URL params)
│   │   ├── CalendarView.tsx         # Grade mensal com dots nos dias com eventos
│   │   └── FavoriteButton.tsx       # Heart button com modal de login
│   └── admin/
│       └── EventForm.tsx            # Formulário compartilhado criar/editar eventos
│
├── lib/
│   ├── api.ts                       # Helpers de API: ok(), err(), parsePagination()
│   ├── actions/
│   │   ├── auth.ts                  # signIn, signUp, signOut, resetPassword
│   │   ├── suggestions.ts           # submitSuggestion + envio de e-mail Resend
│   │   └── admin.ts                 # CRUD de eventos, toggleFeatured, approveSuggestion
│   ├── supabase/
│   │   ├── client.ts                # Cliente browser (anon key)
│   │   ├── server.ts                # createClient() + createAdminClient()
│   │   └── database.types.ts        # Tipos TypeScript do schema (manter sincronizado)
│   └── types/
│       └── index.ts                 # Re-exports: Event, Venue, EventSuggestion…
│
├── services/
│   └── scraper/
│       ├── index.ts                 # Runner: executa todos os scrapers em sequência
│       ├── lib/upsertEvents.ts      # Upsert no Supabase com chave (venue,start,title)
│       └── scrapers/
│           ├── osesp.ts
│           ├── municipal.ts
│           ├── saopedro.ts
│           └── culturaartistica.ts
│
├── messages/
│   ├── pt.json                      # Traduções PT-BR
│   └── en.json                      # Traduções EN
│
├── i18n/
│   ├── request.ts                   # Configuração next-intl server-side
│   └── routing.ts                   # Locales: ["pt", "en"], default: "pt"
│
├── supabase/
│   ├── config.toml
│   ├── seed.sql
│   └── migrations/                  # SQL versionado (aplicar em ordem)
│
├── .github/
│   └── workflows/
│       └── ci.yml                   # CI: lint + typecheck em push/PR
│
├── vercel.json                      # Cron Job: POST /api/scrape às 09:00 UTC
├── next.config.ts                   # next-intl + remotePatterns para imagens
├── tsconfig.json
└── .env.example                     # Referência de todas as variáveis de ambiente
```

---

## Banco de Dados

### Tabelas principais

| Tabela | Descrição |
|---|---|
| `venues` | Casas de espetáculo (Sala São Paulo, Teatro Municipal…) |
| `events` | Eventos de música clássica com título PT/EN, data, imagem, link de ingresso |
| `event_suggestions` | Sugestões enviadas pelo público, moderadas pelos admins |
| `user_favorites` | Relação N:N entre usuários autenticados e eventos favoritos |

### Row Level Security

- **`venues`** e **`events`**: leitura pública; escrita apenas via service role (admin/scraper)
- **`event_suggestions`**: qualquer pessoa pode inserir; leitura restrita ao próprio usuário ou service role
- **`user_favorites`**: CRUD restrito ao `auth.uid()` do usuário

### Regenerar tipos TypeScript

Sempre que modificar o schema, regenere os tipos:

```bash
npx supabase gen types typescript --project-id <project-id> > lib/supabase/database.types.ts
```

> Após regenerar, verifique se `Views` e `Functions` existem no tipo `Database["public"]` — são necessários para o `SupabaseClient` genérico funcionar corretamente com TypeScript.

---

## Autenticação

Usa **Supabase Auth** com suporte a:

- E-mail + senha
- OAuth Google
- Reset de senha por e-mail

### Tornar um usuário admin

No painel Supabase → Authentication → Users, edite o campo `user_metadata` do usuário:

```json
{ "role": "admin" }
```

Ou via SQL:

```sql
update auth.users
set raw_user_meta_data = raw_user_meta_data || '{"role":"admin"}'::jsonb
where email = 'admin@example.com';
```

---

## Scraper

O scraper coleta eventos das 4 fontes prioritárias usando **Cheerio** (HTML estático).

### Executar manualmente

```bash
npm run scrape
```

### Como funciona

1. Cada scraper em `services/scraper/scrapers/` busca páginas públicas de programação
2. Os eventos extraídos passam por `lib/upsertEvents.ts`
3. O upsert usa a chave `(venue_id, start_at, title_pt)` para evitar duplicatas
4. Todos os eventos têm `source = 'scraper'`
5. Um delay de 1 segundo entre páginas evita rate limiting

### Saída esperada

```
🎼 Clássica SP — Scraper starting

──────────────────────────────────────────
Source              Scraped  Upserted  Status
──────────────────────────────────────────
osesp               12       10        ✅
municipal           8        8         ✅
saopedro            0        0         ⚠️ (venue ID não configurado)
culturaartistica    5        5         ✅
──────────────────────────────────────────

Done in 7.3s
```

### Ajustar seletores CSS

Se o DOM de um site mudar, edite apenas o arquivo do scraper correspondente em `services/scraper/scrapers/`. O resto da pipeline não precisa ser alterado.

### Acionar via API

```bash
curl -X POST https://seu-dominio.vercel.app/api/scrape \
  -H "Authorization: Bearer $CRON_SECRET"
```

---

## Painel de Administração

Acesse em **`/[locale]/admin`** (ex.: `/pt/admin`).

> Requer usuário com `user_metadata.role === "admin"`. Ver [seção de autenticação](#autenticação).

### Funcionalidades

| Seção | O que faz |
|---|---|
| **Dashboard** | Contagens de eventos, sugestões pendentes e destaques ativos |
| **Eventos → Lista** | Tabela completa com toggle de destaque (★), editar e excluir inline |
| **Eventos → Novo** | Formulário com upload de imagem para o bucket `event-images` |
| **Eventos → Editar** | Formulário pré-populado; nova imagem substitui a anterior |
| **Sugestões → Pendentes** | Cards com aprovar (cria evento) + rejeitar |
| **Executar scraper** | Botão na sidebar que aciona `POST /api/scrape` |

### Fluxo de aprovação de sugestão

```
Sugestão pendente → Admin seleciona venue → "Confirmar aprovação"
  → Cria evento na tabela events (source: 'manual')
  → Atualiza suggestion.status = 'approved'
```

---

## Internacionalização (i18n)

Usa **next-intl** com 2 locales: `pt` (padrão) e `en`.

### Adicionar uma nova chave de tradução

1. Adicione a chave em `messages/pt.json`
2. Adicione a tradução em `messages/en.json`
3. Use nos Server Components:
   ```tsx
   import { getTranslations } from "next-intl/server";
   const t = await getTranslations("namespace");
   ```
4. Use nos Client Components:
   ```tsx
   import { useTranslations } from "next-intl";
   const t = useTranslations("namespace");
   ```

### Adicionar um novo locale

Edite `i18n/routing.ts`:

```ts
export const routing = defineRouting({
  locales: ["pt", "en", "es"],   // adicione aqui
  defaultLocale: "pt",
});
```

E crie `messages/es.json` com as traduções.

---

## API REST

Todos os endpoints retornam JSON. Erros seguem o formato:

```json
{ "error": "mensagem de erro" }
```

### Endpoints públicos

| Método | Endpoint | Descrição |
|---|---|---|
| `GET` | `/api/events` | Lista paginada de eventos |
| `GET` | `/api/events/:id` | Detalhe de um evento |
| `POST` | `/api/suggestions` | Enviar sugestão pública |

#### Parâmetros de `/api/events`

| Parâmetro | Tipo | Descrição |
|---|---|---|
| `venue` | UUID | Filtrar por local |
| `date_from` | ISO date | Data mínima de início |
| `date_to` | ISO date | Data máxima de início |
| `featured` | `true`/`false` | Apenas destaques |
| `page` | número | Página (default: 1) |
| `page_size` | número | Itens por página (default: 20, max: 100) |

#### Body de `POST /api/suggestions`

```json
{
  "title": "Nome do concerto",
  "venue_name": "Nome do local",
  "contact_email": "seu@email.com",
  "description": "Descrição opcional",
  "event_date": "2025-10-15",
  "event_url": "https://link-opcional.com"
}
```

### Endpoints autenticados

| Método | Endpoint | Descrição |
|---|---|---|
| `POST` | `/api/favorites` | Adicionar favorito |
| `DELETE` | `/api/favorites` | Remover favorito |
| `GET` | `/api/user/favorites` | Favoritos do usuário |

Body para POST/DELETE `/api/favorites`:
```json
{ "event_id": "uuid-do-evento" }
```

### Endpoint de cron

| Método | Endpoint | Header obrigatório |
|---|---|---|
| `POST` | `/api/scrape` | `Authorization: Bearer <CRON_SECRET>` |

---

## Design System

Fundo escuro inspirado no Fever. Variáveis CSS globais definidas em `app/globals.css`:

| Variável | Valor | Uso |
|---|---|---|
| `--bg-primary` | `#0d0d0d` | Fundo da página |
| `--bg-surface` | `#161616` | Header, footer, superfícies |
| `--bg-card` | `#1c1c1c` | Cards de eventos |
| `--border` | `#2a2a2a` | Bordas e divisores |
| `--text-primary` | `#f0ede6` | Texto principal |
| `--text-muted` | `#8a8070` | Texto secundário, placeholders |
| `--accent-gold` | `#c9a84c` | Destaque primário (títulos, CTAs) |
| `--accent-gold-light` | `#e2c47a` | Hover states do dourado |
| `--accent-crimson` | `#9b2335` | Erros, ações destrutivas |

**Tipografia:**
- Títulos/headings: **Playfair Display** (serif) — `var(--font-serif)`
- Corpo: **Inter** — `var(--font-sans)`

---

## Deploy (Vercel)

### 1. Conectar repositório

1. Acesse [vercel.com/new](https://vercel.com/new)
2. Importe o repositório GitHub
3. O Vercel detecta Next.js automaticamente

### 2. Variáveis de ambiente

Configure no painel **Vercel → Settings → Environment Variables** todas as variáveis do `.env.example`, incluindo os venue IDs.

> Em produção, altere `NEXT_PUBLIC_APP_URL` para o domínio definitivo (ex.: `https://classicasp.com.br`).

### 3. Build & Deploy

O deploy acontece automaticamente a cada `git push` para `main`/`master`.

Build manual:
```bash
npm run build
```

### 4. Cron Job (scraper automático)

O arquivo `vercel.json` já está configurado:

```json
{
  "crons": [
    {
      "path": "/api/scrape",
      "schedule": "0 9 * * *"
    }
  ]
}
```

Isso aciona o scraper diariamente às **09:00 UTC (06:00 BRT)**.

> No plano **Hobby** o limite é 1 disparo/dia. Para mais frequência, use o plano Pro ou o GitHub Actions como alternativa.

### 5. Supabase Storage em produção

Certifique-se de que o bucket `event-images` foi criado (migration `004_storage.sql`) e está com política de leitura pública habilitada.

---

## CI/CD

O workflow `.github/workflows/ci.yml` roda em cada push e pull request:

```
npm ci → npm run lint → npm run typecheck
```

Para rodar as mesmas verificações localmente:

```bash
npm run lint       # ESLint
npm run typecheck  # TypeScript
```

### Scraper via GitHub Actions (alternativa ao Vercel Cron)

Crie `.github/workflows/scrape.yml`:

```yaml
name: Scraper diário
on:
  schedule:
    - cron: "0 9 * * *"   # 06:00 BRT (UTC-3)
  workflow_dispatch:        # permite disparar manualmente

jobs:
  scrape:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run scrape
        env:
          NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.NEXT_PUBLIC_SUPABASE_URL }}
          SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}
          OSESP_VENUE_ID: ${{ secrets.OSESP_VENUE_ID }}
          MUNICIPAL_VENUE_ID: ${{ secrets.MUNICIPAL_VENUE_ID }}
          SAO_PEDRO_VENUE_ID: ${{ secrets.SAO_PEDRO_VENUE_ID }}
          CULTURA_VENUE_ID: ${{ secrets.CULTURA_VENUE_ID }}
```

Configure os secrets em **GitHub → Settings → Secrets and variables → Actions**.

---

## Fontes de Eventos

| Fonte | URL | Método | Scraper |
|---|---|---|---|
| Osesp / Sala São Paulo | [osesp.art.br](https://osesp.art.br) | Cheerio (HTML estático) | `scrapers/osesp.ts` |
| Teatro Municipal de SP | [theatromunicipal.org.br](https://theatromunicipal.org.br) | Cheerio | `scrapers/municipal.ts` |
| Theatro São Pedro | [theatrosaopedro.org.br](https://theatrosaopedro.org.br) | Cheerio | `scrapers/saopedro.ts` |
| Cultura Artística | [culturaartistica.com.br](https://culturaartistica.com.br) | Cheerio | `scrapers/culturaartistica.ts` |
| Outros | — | Cadastro manual pelo admin | — |

> Se algum site adotar renderização JavaScript (SPA/CSR), substitua o `fetchPage()` do scraper correspondente por Puppeteer ou Playwright. A interface `ScrapedEvent` e o runner permanecem inalterados.

---

## Contribuindo

1. Faça fork do repositório
2. Crie uma branch: `git checkout -b feat/minha-feature`
3. Faça suas alterações e confirme que passam em CI:
   ```bash
   npm run lint && npm run typecheck
   ```
4. Abra um Pull Request para `main`

---

## Licença

MIT
