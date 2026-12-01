/**
 * Edit event page — /[locale]/admin/events/[id]/edit
 */

import { notFound } from "next/navigation";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { updateEvent } from "@/lib/actions/admin";
import EventForm from "@/components/admin/EventForm";
import type { Event, Venue } from "@/lib/types";

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export default async function EditEventPage({ params }: Props) {
  const { locale, id } = await params;
  const admin = await createAdminClient();

  const [{ data: eventData, error }, { data: venuesData }] = await Promise.all([
    admin.from("events").select("*, venue:venues(*)").eq("id", id).single(),
    admin.from("venues").select("*").order("name"),
  ]);

  if (error || !eventData) notFound();

  const event = eventData as Event;
  const venues = (venuesData ?? []) as Venue[];

  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div>
        <Link
          href={`/${locale}/admin/events`}
          className="text-xs mb-3 inline-flex transition-colors hover:text-[var(--accent-gold)]"
          style={{ color: "var(--text-muted)" }}
        >
          ← Voltar à lista
        </Link>
        <h1
          className="text-2xl font-bold"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          Editar Evento
        </h1>
        <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
          {event.title_pt}
        </p>
      </div>

      <EventForm
        action={updateEvent}
        event={event}
        venues={venues}
        locale={locale}
      />
    </div>
  );
}
