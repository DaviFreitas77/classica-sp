/**
 * Admin events list — /[locale]/admin/events
 *
 * Full list of all events with inline actions:
 * toggle featured, edit, delete.
 */

import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import type { Event } from "@/lib/types";
import AdminEventRow from "./AdminEventRow";

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}

const PAGE_SIZE = 30;

export default async function AdminEventsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10));
  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const admin = await createAdminClient();

  const { data: eventsRaw, count } = await admin
    .from("events")
    .select("*, venue:venues(*)", { count: "exact" })
    .order("start_at", { ascending: false })
    .range(from, to);

  const events = (eventsRaw ?? []) as Event[];
  const totalPages = Math.ceil((count ?? 0) / PAGE_SIZE);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ fontFamily: "var(--font-serif)" }}>
          Eventos
        </h1>
        <Link
          href={`/${locale}/admin/events/new`}
          className="px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
          style={{ background: "var(--accent-gold)", color: "var(--bg-primary)" }}
        >
          + Novo Evento
        </Link>
      </div>

      <div
        className="rounded-xl overflow-hidden"
        style={{ border: "1px solid var(--border)" }}
      >
        <table className="w-full text-sm">
          <thead>
            <tr style={{ background: "var(--bg-surface)" }}>
              {["Título", "Local", "Data", "Destaque", "Fonte", "Ações"].map((h) => (
                <th
                  key={h}
                  className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wide"
                  style={{ color: "var(--text-muted)" }}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {events.map((event, i) => (
              <AdminEventRow
                key={event.id}
                event={event}
                locale={locale}
                stripe={i % 2 === 0}
              />
            ))}
            {events.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-4 py-10 text-center text-sm"
                  style={{ color: "var(--text-muted)" }}
                >
                  Nenhum evento encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex gap-2 justify-center">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/${locale}/admin/events?page=${p}`}
              className="px-3 py-1.5 rounded-md text-xs"
              style={{
                background: p === page ? "var(--accent-gold)" : "var(--bg-card)",
                color: p === page ? "var(--bg-primary)" : "var(--text-muted)",
                border: p === page ? "none" : "1px solid var(--border)",
                fontWeight: p === page ? 600 : undefined,
              }}
            >
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
