/**
 * New event page — /[locale]/admin/events/new
 */

import { createAdminClient } from "@/lib/supabase/server";
import { createEvent } from "@/lib/actions/admin";
import EventForm from "@/components/admin/EventForm";
import type { Venue } from "@/lib/types";
import Link from "next/link";

interface Props {
  params: Promise<{ locale: string }>;
}

export default async function NewEventPage({ params }: Props) {
  const { locale } = await params;
  const admin = await createAdminClient();

  const { data } = await admin.from("venues").select("*").order("name");
  const venues = (data ?? []) as Venue[];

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
          Novo Evento
        </h1>
      </div>

      <EventForm action={createEvent} venues={venues} locale={locale} />
    </div>
  );
}
