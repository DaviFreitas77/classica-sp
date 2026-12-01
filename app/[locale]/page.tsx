/**
 * Home page — /[locale]
 *
 * Server component: fetches featured events (hero) + upcoming events (grid).
 * Uses the internal API helpers directly (not fetch) for SSR.
 */

import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import HeroSection from "@/components/events/HeroSection";
import EventGrid from "@/components/events/EventGrid";
import type { Event } from "@/lib/types";

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isPt = locale === "pt";
  return {
    title: isPt ? "Início" : "Home",
    description: isPt
      ? "Descubra concertos, recitais e óperas pelos melhores palcos de São Paulo."
      : "Discover concerts, recitals and operas at the finest stages in São Paulo.",
    openGraph: {
      title: isPt ? "Clássica SP — Música Clássica em São Paulo" : "Clássica SP — Classical Music in São Paulo",
    },
    alternates: {
      canonical: `/${locale}`,
      languages: { pt: "/pt", en: "/en" },
    },
  };
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations("home");

  const supabase = await createClient();

  // Current user (for favorites state)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Featured events (hero banner)
  const { data: featuredData } = await supabase
    .from("events")
    .select("*, venue:venues(*)")
    .eq("is_featured", true)
    .gte("start_at", new Date().toISOString())
    .order("start_at", { ascending: true })
    .limit(1);

  const featuredEvents = (featuredData ?? []) as Event[];

  // Upcoming events (next 20)
  const { data: upcomingData } = await supabase
    .from("events")
    .select("*, venue:venues(*)")
    .gte("start_at", new Date().toISOString())
    .order("start_at", { ascending: true })
    .limit(20);

  const upcomingEvents = (upcomingData ?? []) as Event[];

  // Favorites for the current user
  let favoritedIds = new Set<string>();
  if (user) {
    const { data: favData } = await supabase
      .from("user_favorites")
      .select("event_id")
      .eq("user_id", user.id);
    favoritedIds = new Set((favData ?? []).map((f) => f.event_id));
  }

  const heroEvent = featuredEvents[0] ?? upcomingEvents[0] ?? null;

  return (
    <>
      {/* Hero */}
      {heroEvent ? (
        <HeroSection event={heroEvent} locale={locale} />
      ) : (
        <div
          className="w-full flex items-center justify-center py-24 text-sm"
          style={{ background: "var(--bg-surface)", color: "var(--text-muted)" }}
        >
          {t("no_featured")}
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 flex flex-col gap-12">
        {/* Featured grid (if more than 1 featured) */}
        {featuredEvents.length > 1 && (
          <section>
            <h2
              className="text-2xl font-bold mb-6"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              {t("featured")}
            </h2>
            <EventGrid
              events={featuredEvents.slice(1)}
              locale={locale}
              favoritedIds={favoritedIds}
              isAuthenticated={!!user}
            />
          </section>
        )}

        {/* Upcoming */}
        <section>
          <div className="flex items-center justify-between mb-6 gap-4">
            <h2
              className="text-2xl font-bold"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              {t("upcoming")}
            </h2>
            <Link
              href={`/${locale}/events`}
              className="text-sm font-medium transition-colors hover:text-[var(--accent-gold-light)]"
              style={{ color: "var(--accent-gold)" }}
            >
              {t("see_all")} →
            </Link>
          </div>

          {upcomingEvents.length === 0 ? (
            <p className="py-10 text-center text-sm" style={{ color: "var(--text-muted)" }}>
              {t("no_upcoming")}
            </p>
          ) : (
            <EventGrid
              events={upcomingEvents}
              locale={locale}
              favoritedIds={favoritedIds}
              isAuthenticated={!!user}
            />
          )}
        </section>
      </div>
    </>
  );
}
