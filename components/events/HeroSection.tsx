/**
 * HeroSection — large editorial banner for featured event(s).
 * Uses the first featured event's image as full-bleed background.
 * Server component.
 */

import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { format } from "date-fns";
import { ptBR, enUS } from "date-fns/locale";
import { MapPin, Calendar, Ticket } from "lucide-react";
import type { Event } from "@/lib/types";

interface Props {
  event: Event;
  locale: string;
}

export default async function HeroSection({ event, locale }: Props) {
  const t = await getTranslations("events");
  const dateFnsLocale = locale === "pt" ? ptBR : enUS;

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

  return (
    <section className="relative w-full overflow-hidden" style={{ minHeight: "480px" }}>
      {/* Background image */}
      {event.image_url ? (
        <Image
          src={event.image_url}
          alt={title}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      ) : (
        <div className="absolute inset-0" style={{ background: "var(--bg-surface)" }} />
      )}

      {/* Dark gradient overlay */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to right, rgba(13,13,13,0.95) 0%, rgba(13,13,13,0.75) 55%, rgba(13,13,13,0.3) 100%)",
        }}
      />

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-16 md:py-24 flex flex-col justify-end h-full" style={{ minHeight: "480px" }}>
        <div className="max-w-xl flex flex-col gap-4">
          {/* Featured badge */}
          <span
            className="self-start px-2.5 py-0.5 text-xs font-semibold rounded-full tracking-widest uppercase"
            style={{ background: "var(--accent-gold)", color: "var(--bg-primary)" }}
          >
            {t("featured_badge")}
          </span>

          <h1
            className="text-3xl sm:text-4xl md:text-5xl font-bold leading-tight"
            style={{ fontFamily: "var(--font-serif)", color: "var(--text-primary)" }}
          >
            {title}
          </h1>

          {description && (
            <p
              className="text-sm sm:text-base line-clamp-3"
              style={{ color: "rgba(240,237,230,0.75)" }}
            >
              {description}
            </p>
          )}

          <div className="flex flex-wrap gap-4 text-sm" style={{ color: "rgba(240,237,230,0.65)" }}>
            {event.venue?.name && (
              <span className="flex items-center gap-1.5">
                <MapPin size={14} />
                {event.venue.name}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <Calendar size={14} />
              {dateFormatted} · {timeFormatted}
            </span>
          </div>

          <div className="flex flex-wrap gap-3 mt-2">
            <Link
              href={`/${locale}/events/${event.id}`}
              className="inline-flex items-center justify-center px-6 py-3 rounded-lg text-sm font-semibold transition-colors"
              style={{ background: "var(--accent-gold)", color: "var(--bg-primary)" }}
            >
              {t("details")}
            </Link>
            {event.ticket_url && (
              <a
                href={event.ticket_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 justify-center px-6 py-3 rounded-lg text-sm font-medium transition-colors"
                style={{
                  border: "1px solid rgba(240,237,230,0.3)",
                  color: "var(--text-primary)",
                  background: "rgba(255,255,255,0.08)",
                }}
              >
                <Ticket size={15} />
                {t("buy_tickets")}
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
