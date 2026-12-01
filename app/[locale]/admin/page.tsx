/**
 * Admin dashboard — /[locale]/admin
 *
 * Shows summary counts: total events, pending suggestions, latest events.
 */

import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/server";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarDays, MessageSquarePlus, Star } from "lucide-react";
import type { Event } from "@/lib/types";

interface Props {
  params: Promise<{ locale: string }>;
}

export default async function AdminDashboard({ params }: Props) {
  const { locale } = await params;
  const admin = await createAdminClient();

  const [
    { count: totalEvents },
    { count: pendingSuggestions },
    { count: featuredEvents },
    { data: latestRaw },
  ] = await Promise.all([
    admin.from("events").select("*", { count: "exact", head: true }),
    admin
      .from("event_suggestions")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
    admin
      .from("events")
      .select("*", { count: "exact", head: true })
      .eq("is_featured", true),
    admin
      .from("events")
      .select("*, venue:venues(*)")
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const latest = (latestRaw ?? []) as Event[];

  const stats = [
    {
      label: "Total de Eventos",
      value: totalEvents ?? 0,
      icon: CalendarDays,
      href: `/${locale}/admin/events`,
    },
    {
      label: "Sugestões Pendentes",
      value: pendingSuggestions ?? 0,
      icon: MessageSquarePlus,
      href: `/${locale}/admin/suggestions`,
    },
    {
      label: "Destaques Ativos",
      value: featuredEvents ?? 0,
      icon: Star,
      href: `/${locale}/admin/events`,
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <h1
        className="text-2xl font-bold"
        style={{ fontFamily: "var(--font-serif)" }}
      >
        Dashboard
      </h1>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map(({ label, value, icon: Icon, href }) => (
          <Link
            key={label}
            href={href}
            className="flex items-center gap-4 p-5 rounded-xl transition-colors hover:border-[var(--accent-gold)]"
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border)",
            }}
          >
            <div
              className="p-2.5 rounded-lg"
              style={{ background: "rgba(201,168,76,0.1)" }}
            >
              <Icon size={20} style={{ color: "var(--accent-gold)" }} />
            </div>
            <div>
              <p
                className="text-2xl font-bold leading-none"
                style={{ fontFamily: "var(--font-serif)" }}
              >
                {value}
              </p>
              <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                {label}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* Latest events */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2
            className="text-lg font-semibold"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Últimos Eventos Adicionados
          </h2>
          <Link
            href={`/${locale}/admin/events/new`}
            className="text-xs font-medium px-3 py-1.5 rounded-lg transition-colors"
            style={{
              background: "var(--accent-gold)",
              color: "var(--bg-primary)",
            }}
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
                {["Título", "Local", "Data", "Destaque", "Ações"].map((h) => (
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
              {latest.map((event, i) => (
                <tr
                  key={event.id}
                  style={{
                    background: i % 2 === 0 ? "var(--bg-card)" : "var(--bg-surface)",
                    borderTop: "1px solid var(--border)",
                  }}
                >
                  <td className="px-4 py-3 font-medium max-w-[200px] truncate">
                    {event.title_pt}
                  </td>
                  <td
                    className="px-4 py-3 text-xs"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {event.venue?.name ?? "—"}
                  </td>
                  <td
                    className="px-4 py-3 text-xs"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {format(new Date(event.start_at), "dd/MM/yyyy", {
                      locale: ptBR,
                    })}
                  </td>
                  <td className="px-4 py-3">
                    {event.is_featured ? (
                      <span
                        className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold"
                        style={{
                          background: "rgba(201,168,76,0.15)",
                          color: "var(--accent-gold)",
                        }}
                      >
                        ★ Destaque
                      </span>
                    ) : (
                      <span
                        className="text-xs"
                        style={{ color: "var(--text-muted)" }}
                      >
                        —
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/${locale}/admin/events/${event.id}/edit`}
                      className="text-xs font-medium hover:text-[var(--accent-gold)] transition-colors"
                      style={{ color: "var(--text-muted)" }}
                    >
                      Editar
                    </Link>
                  </td>
                </tr>
              ))}
              {latest.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-sm"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Nenhum evento cadastrado ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
