/**
 * EventCard — server component.
 * Renders a single event as a Fever-style dark card with image, title,
 * venue, formatted date and an optional featured badge.
 */

import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { format } from "date-fns";
import { ptBR, enUS } from "date-fns/locale";
import { MapPin, Calendar } from "lucide-react";
import type { Event } from "@/lib/types";
import FavoriteButton from "./FavoriteButton";

interface Props {
  event: Event;
  locale: string;
  isFavorited?: boolean;
  isAuthenticated?: boolean;
}

export default async function EventCard({
  event,
  locale,
  isFavorited = false,
  isAuthenticated = false,
}: Props) {
  const t = await getTranslations("events");
  const dateFnsLocale = locale === "pt" ? ptBR : enUS;

  const title = locale === "en" && event.title_en ? event.title_en : event.title_pt;
  const venueName = event.venue?.name ?? "";
  const startDate = new Date(event.start_at);
  const dateFormatted = format(startDate, "d 'de' MMMM", { locale: dateFnsLocale });
  const timeFormatted = format(startDate, "HH'h'mm");

  return (
    <article
      className="group relative flex flex-col overflow-hidden rounded-xl transition-transform duration-200 hover:-translate-y-1"
      style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
    >
      {/* Image */}
      <div className="relative aspect-[16/9] overflow-hidden bg-[var(--bg-surface)]">
        {event.image_url ? (
          <Image
            src={event.image_url}
            alt={title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{ background: "var(--bg-surface)" }}
          >
            <span className="text-4xl opacity-20">🎼</span>
          </div>
        )}

        {/* Featured badge */}
        {event.is_featured && (
          <span
            className="absolute top-3 left-3 px-2 py-0.5 text-xs font-semibold rounded-full tracking-wide"
            style={{ background: "var(--accent-gold)", color: "var(--bg-primary)" }}
          >
            {t("featured_badge")}
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-col flex-1 p-4 gap-3">
        <h3
          className="text-base font-semibold leading-snug line-clamp-2"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          {title}
        </h3>

        <div className="flex flex-col gap-1.5 text-xs mt-auto" style={{ color: "var(--text-muted)" }}>
          {venueName && (
            <span className="flex items-center gap-1.5">
              <MapPin size={12} className="shrink-0" />
              {venueName}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <Calendar size={12} className="shrink-0" />
            {dateFormatted} · {timeFormatted}
          </span>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: "var(--border)" }}>
          <Link
            href={`/${locale}/events/${event.id}`}
            className="text-xs font-medium transition-colors hover:text-[var(--accent-gold)]"
            style={{ color: "var(--accent-gold)" }}
          >
            {t("details")}
          </Link>
          <FavoriteButton
            eventId={event.id}
            initialFavorited={isFavorited}
            isAuthenticated={isAuthenticated}
            locale={locale}
          />
        </div>
      </div>
    </article>
  );
}
