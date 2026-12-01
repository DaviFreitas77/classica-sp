/**
 * Admin suggestions — /[locale]/admin/suggestions
 *
 * Lists all event suggestions grouped by status (pending first).
 * Approve action requires choosing a venue; reject is immediate.
 */

import { createAdminClient } from "@/lib/supabase/server";
import type { EventSuggestion, Venue } from "@/lib/types";
import SuggestionRow from "./SuggestionRow";

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}

export default async function AdminSuggestionsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const sp = await searchParams;
  const statusFilter = sp.status ?? "pending";

  const admin = await createAdminClient();

  const [{ data: suggestionsRaw }, { data: venuesRaw }] = await Promise.all([
    admin
      .from("event_suggestions")
      .select("*")
      .eq("status", statusFilter as "pending" | "approved" | "rejected")
      .order("created_at", { ascending: false }),
    admin.from("venues").select("*").order("name"),
  ]);

  const suggestions = (suggestionsRaw ?? []) as EventSuggestion[];
  const venues = (venuesRaw ?? []) as Venue[];

  const tabs: { key: string; label: string }[] = [
    { key: "pending", label: "Pendentes" },
    { key: "approved", label: "Aprovadas" },
    { key: "rejected", label: "Rejeitadas" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <h1
        className="text-2xl font-bold"
        style={{ fontFamily: "var(--font-serif)" }}
      >
        Sugestões de Eventos
      </h1>

      {/* Status tabs */}
      <div className="flex gap-2">
        {tabs.map(({ key, label }) => (
          <a
            key={key}
            href={`/${locale}/admin/suggestions?status=${key}`}
            className="px-4 py-1.5 rounded-full text-sm font-medium transition-colors"
            style={{
              background: statusFilter === key ? "var(--accent-gold)" : "var(--bg-card)",
              color: statusFilter === key ? "var(--bg-primary)" : "var(--text-muted)",
              border: statusFilter === key ? "none" : "1px solid var(--border)",
            }}
          >
            {label}
          </a>
        ))}
      </div>

      {/* List */}
      <div className="flex flex-col gap-3">
        {suggestions.length === 0 && (
          <p
            className="py-10 text-center text-sm"
            style={{ color: "var(--text-muted)" }}
          >
            Nenhuma sugestão {statusFilter === "pending" ? "pendente" : statusFilter === "approved" ? "aprovada" : "rejeitada"}.
          </p>
        )}
        {suggestions.map((sug) => (
          <SuggestionRow
            key={sug.id}
            suggestion={sug}
            venues={venues}
            isPending={statusFilter === "pending"}
          />
        ))}
      </div>
    </div>
  );
}
