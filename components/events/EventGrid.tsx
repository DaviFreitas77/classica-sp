/**
 * EventGrid — responsive CSS grid of EventCard components.
 * Server component — receives events, delegates card rendering.
 */

import { getTranslations } from "next-intl/server";
import type { Event } from "@/lib/types";
import EventCard from "./EventCard";

interface Props {
  events: Event[];
  locale: string;
  favoritedIds?: Set<string>;
  isAuthenticated?: boolean;
}

export default async function EventGrid({
  events,
  locale,
  favoritedIds = new Set(),
  isAuthenticated = false,
}: Props) {
  const t = await getTranslations("events");

  if (events.length === 0) {
    return (
      <p className="py-16 text-center text-sm" style={{ color: "var(--text-muted)" }}>
        {t("no_events")}
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {events.map((event) => (
        <EventCard
          key={event.id}
          event={event}
          locale={locale}
          isFavorited={favoritedIds.has(event.id)}
          isAuthenticated={isAuthenticated}
        />
      ))}
    </div>
  );
}
