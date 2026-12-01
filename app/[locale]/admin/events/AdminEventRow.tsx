"use client";

/**
 * AdminEventRow — single event row in the admin events table.
 * Client component so it can call Server Actions for toggle/delete inline.
 */

import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Star, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useTransition } from "react";
import { deleteEvent, toggleFeatured } from "@/lib/actions/admin";
import type { Event } from "@/lib/types";

interface Props {
  event: Event;
  locale: string;
  stripe: boolean;
}

export default function AdminEventRow({ event, locale, stripe }: Props) {
  const [isPending, startTransition] = useTransition();

  function handleToggleFeatured() {
    startTransition(async () => {
      const result = await toggleFeatured(event.id, event.is_featured);
      if (!result.ok) toast.error(result.error);
      else toast.success(event.is_featured ? "Destaque removido" : "Marcado como destaque");
    });
  }

  function handleDelete() {
    if (!confirm(`Excluir "${event.title_pt}"? Esta ação não pode ser desfeita.`)) return;
    startTransition(async () => {
      const result = await deleteEvent(event.id);
      if (!result.ok) toast.error(result.error);
      else toast.success("Evento excluído");
    });
  }

  return (
    <tr
      style={{
        background: stripe ? "var(--bg-card)" : "var(--bg-surface)",
        borderTop: "1px solid var(--border)",
        opacity: isPending ? 0.5 : 1,
        transition: "opacity 0.15s",
      }}
    >
      <td className="px-4 py-3 font-medium max-w-[220px]">
        <span className="line-clamp-2 leading-snug">{event.title_pt}</span>
      </td>
      <td className="px-4 py-3 text-xs" style={{ color: "var(--text-muted)" }}>
        {event.venue?.name ?? "—"}
      </td>
      <td className="px-4 py-3 text-xs" style={{ color: "var(--text-muted)" }}>
        {format(new Date(event.start_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
      </td>
      <td className="px-4 py-3">
        <button
          onClick={handleToggleFeatured}
          disabled={isPending}
          title={event.is_featured ? "Remover destaque" : "Marcar como destaque"}
          className="p-1 rounded transition-colors cursor-pointer disabled:opacity-50"
          style={{ color: event.is_featured ? "var(--accent-gold)" : "var(--text-muted)" }}
        >
          <Star size={15} fill={event.is_featured ? "currentColor" : "none"} />
        </button>
      </td>
      <td className="px-4 py-3">
        <span
          className="text-xs px-2 py-0.5 rounded-full"
          style={{
            background: event.source === "scraper" ? "rgba(155,35,53,0.15)" : "rgba(201,168,76,0.12)",
            color: event.source === "scraper" ? "var(--accent-crimson)" : "var(--accent-gold)",
          }}
        >
          {event.source}
        </span>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-3">
          <Link
            href={`/${locale}/admin/events/${event.id}/edit`}
            className="p-1 rounded transition-colors hover:text-[var(--accent-gold)]"
            style={{ color: "var(--text-muted)" }}
            title="Editar"
          >
            <Pencil size={14} />
          </Link>
          <button
            onClick={handleDelete}
            disabled={isPending}
            className="p-1 rounded transition-colors hover:text-[var(--accent-crimson)] cursor-pointer disabled:opacity-50"
            style={{ color: "var(--text-muted)" }}
            title="Excluir"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
}
