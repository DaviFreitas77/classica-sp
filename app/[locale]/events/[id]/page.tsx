/**
 * Event detail page — /[locale]/events/[id]
 *
 * Server component with generateMetadata for SEO.
 * Shows full event info + buy tickets CTA + favorite button.
 */

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { format } from "date-fns";
import { ptBR, enUS } from "date-fns/locale";
import { MapPin, Calendar, Clock, ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import FavoriteButton from "@/components/events/FavoriteButton";
import type { Event } from "@/lib/types";

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

// ─── Metadata ─────────────────────────────────────────────────────────────────

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("events")
    .select("*, venue:venues(*)")
    .eq("id", id)
    .single();

  if (!data) return { title: "Evento — Clássica SP" };

  const event = data as Event;
  const title =
    locale === "en" && event.title_en ? event.title_en : event.title_pt;
  const description =
    (locale === "en" && event.description_en
      ? event.description_en
      : event.description_pt) ?? undefined;

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://classicasp.com.br";

  return {
    title,
    description,
    alternates: {
      canonical: `/${locale}/events/${id}`,
      languages: {
        pt: `/pt/events/${id}`,
        en: `/en/events/${id}`,
      },
    },
    openGraph: {
      title,
      description,
      siteName: "Clássica SP",
      locale: locale === "pt" ? "pt_BR" : "en_US",
      alternateLocale: locale === "pt" ? "en_US" : "pt_BR",
      type: "article",
      url: `${appUrl}/${locale}/events/${id}`,
      images: event.image_url
        ? [{ url: event.image_url, width: 1200, height: 630, alt: title }]
        : [{ url: "/og-default.png", width: 1200, height: 630, alt: "Clássica SP" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: event.image_url ? [event.image_url] : ["/og-default.png"],
    },
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function EventDetailPage({ params }: Props) {
  const { locale, id } = await params;
  const t = await getTranslations("events");
  const dateFnsLocale = locale === "pt" ? ptBR : enUS;

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("events")
    .select("*, venue:venues(*)")
    .eq("id", id)
    .single();

  if (error || !data) notFound();

  const event = data as Event;
  const title = locale === "en" && event.title_en ? event.title_en : event.title_pt;
  const description =
    locale === "en" && event.description_en
      ? event.description_en
      : event.description_pt;

  const startDate = new Date(event.start_at);
  const dateFormatted = format(startDate, "EEEE, d 'de' MMMM 'de' yyyy", {
    locale: dateFnsLocale,
  });
  const timeFormatted = format(startDate, "HH'h'mm");

  // Current user + favorites
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let isFavorited = false;
  if (user) {
    const { data: fav } = await supabase
      .from("user_favorites")
      .select("event_id")
      .eq("user_id", user.id)
      .eq("event_id", event.id)
      .maybeSingle();
    isFavorited = !!fav;
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      {/* Back link */}
      <Link
        href={`/${locale}/events`}
        className="inline-flex text-sm mb-8 transition-colors hover:text-[var(--accent-gold)]"
        style={{ color: "var(--text-muted)" }}
      >
        {t("back")}
      </Link>

      <article className="flex flex-col gap-8">
        {/* Hero image */}
        {event.image_url && (
          <div className="relative w-full overflow-hidden rounded-2xl" style={{ aspectRatio: "16/7" }}>
            <Image
              src={event.image_url}
              alt={title}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 960px"
              className="object-cover"
            />
            {event.is_featured && (
              <span
                className="absolute top-4 left-4 px-2.5 py-0.5 text-xs font-semibold rounded-full tracking-widest uppercase"
                style={{ background: "var(--accent-gold)", color: "var(--bg-primary)" }}
              >
                {t("featured_badge")}
              </span>
            )}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-8">
          {/* Main content */}
          <div className="flex-1 flex flex-col gap-6">
            <h1
              className="text-3xl sm:text-4xl font-bold leading-tight"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              {title}
            </h1>

            {description && (
              <p
                className="text-base leading-relaxed whitespace-pre-line"
                style={{ color: "rgba(240,237,230,0.8)" }}
              >
                {description}
              </p>
            )}
          </div>

          {/* Info sidebar */}
          <aside
            className="w-full lg:w-72 shrink-0 flex flex-col gap-4 p-6 rounded-xl self-start"
            style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
          >
            {/* Date */}
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                {t("date")}
              </span>
              <span className="flex items-center gap-2 text-sm capitalize">
                <Calendar size={14} style={{ color: "var(--accent-gold)" }} />
                {dateFormatted}
              </span>
            </div>

            {/* Time */}
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                {t("time")}
              </span>
              <span className="flex items-center gap-2 text-sm">
                <Clock size={14} style={{ color: "var(--accent-gold)" }} />
                {timeFormatted}
              </span>
            </div>

            {/* Venue */}
            {event.venue && (
              <div className="flex flex-col gap-1">
                <span className="text-xs font-medium uppercase tracking-wide" style={{ color: "var(--text-muted)" }}>
                  {t("venue")}
                </span>
                <span className="flex items-start gap-2 text-sm">
                  <MapPin size={14} className="mt-0.5 shrink-0" style={{ color: "var(--accent-gold)" }} />
                  <span>
                    {event.venue.name}
                    {event.venue.address && (
                      <span className="block text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                        {event.venue.address}
                      </span>
                    )}
                  </span>
                </span>
              </div>
            )}

            <hr style={{ borderColor: "var(--border)" }} />

            {/* CTA buttons */}
            <div className="flex flex-col gap-3">
              {event.ticket_url && (
                <a
                  href={event.ticket_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full px-5 py-3 rounded-lg text-sm font-semibold transition-colors"
                  style={{ background: "var(--accent-gold)", color: "var(--bg-primary)" }}
                >
                  <ExternalLink size={15} />
                  {t("buy_tickets")}
                </a>
              )}
              <FavoriteButton
                eventId={event.id}
                initialFavorited={isFavorited}
                isAuthenticated={!!user}
                locale={locale}
              />
            </div>
          </aside>
        </div>
      </article>
    </div>
  );
}
