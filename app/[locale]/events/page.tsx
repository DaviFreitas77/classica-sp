/**
 * Events listing page — /[locale]/events
 *
 * Server component: reads filters from searchParams, fetches events + venues,
 * renders FilterBar (client) + EventGrid + CalendarView.
 *
 * Pagination: page param, 20 items per page.
 */

import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import FilterBar from "@/components/events/FilterBar";
import EventGrid from "@/components/events/EventGrid";
import CalendarView from "@/components/events/CalendarView";
import type { Event, Venue } from "@/lib/types";

const PAGE_SIZE = 20;

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isPt = locale === "pt";
  return {
    title: isPt ? "Eventos" : "Events",
    description: isPt
      ? "Todos os concertos, recitais e óperas em cartaz nos principais palcos de São Paulo."
      : "All concerts, recitals and operas currently on stage at the main venues in São Paulo.",
    alternates: {
      canonical: `/${locale}/events`,
      languages: { pt: "/pt/events", en: "/en/events" },
    },
  };
}

function sp(val: string | string[] | undefined): string {
  return Array.isArray(val) ? (val[0] ?? "") : (val ?? "");
}

export default async function EventsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const filters = await searchParams;
  const t = await getTranslations("events");

  const venue = sp(filters.venue);
  const dateFrom = sp(filters.date_from);
  const dateTo = sp(filters.date_to);
  const featured = sp(filters.featured);
  const page = Math.max(1, parseInt(sp(filters.page) || "1", 10));

  const supabase = await createClient();

  // Current user
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Build events query
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  let query = supabase
    .from("events")
    .select("*, venue:venues(*)", { count: "exact" })
    .gte("start_at", new Date().toISOString())
    .order("start_at", { ascending: true })
    .range(from, to);

  if (venue) query = query.eq("venue_id", venue);
  if (dateFrom) query = query.gte("start_at", dateFrom);
  if (dateTo) query = query.lte("start_at", dateTo + "T23:59:59");
  if (featured === "true") query = query.eq("is_featured", true);

  const { data: eventsData, count } = await query;
  const events = (eventsData ?? []) as Event[];
  const totalPages = Math.ceil((count ?? 0) / PAGE_SIZE);

  // Venues for filter dropdown
  const { data: venuesData } = await supabase
    .from("venues")
    .select("*")
    .order("name");
  const venues = (venuesData ?? []) as Venue[];

  // Favorites
  let favoritedIds = new Set<string>();
  if (user) {
    const { data: favData } = await supabase
      .from("user_favorites")
      .select("event_id")
      .eq("user_id", user.id);
    favoritedIds = new Set((favData ?? []).map((f) => f.event_id));
  }

  // All upcoming events for calendar dots (up to 500, no pagination)
  const { data: calData } = await supabase
    .from("events")
    .select("id, start_at")
    .gte("start_at", new Date().toISOString())
    .limit(500);
                                          const calEvents = (calData ?? []) as Pick<Event, "id" | "start_at">[];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 flex flex-col gap-8">
      <h1
        className="text-3xl font-bold"
        style={{ fontFamily: "var(--font-serif)" }}
      >
        {t("title")}
      </h1>

      {/* Filters */}
      <Suspense>
        <FilterBar venues={venues} />
      </Suspense>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Main grid */}
        <div className="flex-1 min-w-0">
          <EventGrid
            events={events}
            locale={locale}
            favoritedIds={favoritedIds}
            isAuthenticated={!!user}
          />

          {/* Pagination */}
          {totalPages > 1 && (
            <Pagination page={page} totalPages={totalPages} filters={filters} />
          )}
        </div>

        {/* Calendar sidebar */}
        <aside className="w-full lg:w-72 shrink-0">
          <Suspense>
            <CalendarView
              events={calEvents as Event[]}
              locale={locale}
            />
          </Suspense>
        </aside>
      </div>
    </div>
  );
}

// ─── Pagination ───────────────────────────────────────────────────────────────

function buildPageUrl(
  filters: Record<string, string | string[] | undefined>,
  targetPage: number
) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (k === "page") continue;
    const val = Array.isArray(v) ? v[0] : v;
    if (val) params.set(k, val);
  }
  if (targetPage > 1) params.set("page", String(targetPage));
  const qs = params.toString();
  return qs ? `?${qs}` : "?";
}

function Pagination({
  page,
  totalPages,
  filters,
}: {
  page: number;
  totalPages: number;
  filters: Record<string, string | string[] | undefined>;
}) {
  return (
    <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
      {page > 1 && (
        <a
          href={buildPageUrl(filters, page - 1)}
          className="px-4 py-2 rounded-lg text-sm transition-colors"
          style={{ border: "1px solid var(--border)", color: "var(--text-muted)" }}
        >
          ←
        </a>
      )}
      {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
        const p = i + 1;
        const isCurrent = p === page;
        return (
          <a
            key={p}
            href={buildPageUrl(filters, p)}
            className="px-4 py-2 rounded-lg text-sm transition-colors"
            style={{
              background: isCurrent ? "var(--accent-gold)" : "transparent",
              color: isCurrent ? "var(--bg-primary)" : "var(--text-muted)",
              border: isCurrent ? "none" : "1px solid var(--border)",
              fontWeight: isCurrent ? "600" : undefined,
            }}
          >
            {p}
          </a>
        );
      })}
      {page < totalPages && (
        <a
          href={buildPageUrl(filters, page + 1)}
          className="px-4 py-2 rounded-lg text-sm transition-colors"
          style={{ border: "1px solid var(--border)", color: "var(--text-muted)" }}
        >
          →
        </a>
      )}
    </nav>
  );
}
