"use client";

/**
 * EventForm — shared form used by both /admin/events/new and /admin/events/[id]/edit.
 *
 * Calls createEvent or updateEvent Server Action via useActionState.
 * On success, redirects to the events list.
 */

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import type { Event, Venue } from "@/lib/types";
import type { ActionResult } from "@/lib/actions/admin";

interface Props {
  action: (prev: ActionResult | undefined, formData: FormData) => Promise<ActionResult>;
  event?: Event;
  venues: Venue[];
  locale: string;
}

export default function EventForm({ action, event, venues, locale }: Props) {
  const router = useRouter();
  const [state, dispatch, pending] = useActionState(action, undefined);
  const isEdit = !!event;

  // On success, navigate away
  useEffect(() => {
    if (state?.ok) {
      toast.success(isEdit ? "Evento atualizado!" : "Evento criado!");
      router.push(`/${locale}/admin/events`);
    } else if (state && !state.ok) {
      toast.error(state.error);
    }
  }, [state, isEdit, locale, router]);

  // Format datetime-local value from ISO string
  function toDatetimeLocal(iso: string | null): string {
    if (!iso) return "";
    return iso.slice(0, 16); // "YYYY-MM-DDTHH:mm"
  }

  return (
    <form action={dispatch} encType="multipart/form-data" className="flex flex-col gap-5 max-w-2xl">
      {event && <input type="hidden" name="id" value={event.id} />}

      {/* Title PT */}
      <Input
        id="title_pt"
        name="title_pt"
        label="Título (PT-BR) *"
        defaultValue={event?.title_pt ?? ""}
        required
        placeholder="Nome do concerto em português"
      />

      {/* Title EN */}
      <Input
        id="title_en"
        name="title_en"
        label="Título (EN)"
        defaultValue={event?.title_en ?? ""}
        placeholder="Concert name in English"
      />

      {/* Description PT */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="description_pt" className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
          Descrição (PT-BR)
        </label>
        <textarea
          id="description_pt"
          name="description_pt"
          rows={4}
          defaultValue={event?.description_pt ?? ""}
          placeholder="Descrição do evento…"
          className="w-full rounded-lg border px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent-gold)] transition-all"
          style={{
            background: "var(--bg-card)",
            borderColor: "var(--border)",
            color: "var(--text-primary)",
          }}
        />
      </div>

      {/* Description EN */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="description_en" className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
          Descrição (EN)
        </label>
        <textarea
          id="description_en"
          name="description_en"
          rows={3}
          defaultValue={event?.description_en ?? ""}
          placeholder="Event description in English…"
          className="w-full rounded-lg border px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent-gold)] transition-all"
          style={{
            background: "var(--bg-card)",
            borderColor: "var(--border)",
            color: "var(--text-primary)",
          }}
        />
      </div>

      {/* Venue */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="venue_id" className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
          Local *
        </label>
        <select
          id="venue_id"
          name="venue_id"
          required
          defaultValue={event?.venue_id ?? ""}
          className="rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-gold)] transition-all"
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border)",
            color: "var(--text-primary)",
          }}
        >
          <option value="">Selecione um local…</option>
          {venues.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </div>

      {/* Start / End dates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="start_at" className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
            Início *
          </label>
          <input
            id="start_at"
            name="start_at"
            type="datetime-local"
            required
            defaultValue={toDatetimeLocal(event?.start_at ?? null)}
            className="rounded-lg border px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-gold)] transition-all"
            style={{
              background: "var(--bg-card)",
              borderColor: "var(--border)",
              color: "var(--text-primary)",
              colorScheme: "dark",
            }}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="end_at" className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
            Fim
          </label>
          <input
            id="end_at"
            name="end_at"
            type="datetime-local"
            defaultValue={toDatetimeLocal(event?.end_at ?? null)}
            className="rounded-lg border px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-gold)] transition-all"
            style={{
              background: "var(--bg-card)",
              borderColor: "var(--border)",
              color: "var(--text-primary)",
              colorScheme: "dark",
            }}
          />
        </div>
      </div>

      {/* Ticket URL */}
      <Input
        id="ticket_url"
        name="ticket_url"
        type="url"
        label="Link de Ingressos"
        defaultValue={event?.ticket_url ?? ""}
        placeholder="https://…"
      />

      {/* Image */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="image" className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>
          Imagem do Evento
        </label>
        {event?.image_url && (
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Imagem atual:{" "}
            <a href={event.image_url} target="_blank" rel="noopener noreferrer"
              className="underline hover:text-[var(--accent-gold)]">
              ver
            </a>
            {" "}— envie outra para substituir
          </p>
        )}
        <input
          id="image"
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="text-sm file:mr-3 file:px-3 file:py-1.5 file:rounded-md file:border-0 file:text-xs file:font-medium file:cursor-pointer"
          style={{
            color: "var(--text-muted)",
          }}
        />
      </div>

      {/* Featured */}
      <label className="flex items-center gap-2.5 cursor-pointer select-none">
        <input
          type="hidden"
          name="is_featured"
          value="false"
        />
        <input
          type="checkbox"
          name="is_featured"
          value="true"
          defaultChecked={event?.is_featured ?? false}
          className="accent-[var(--accent-gold)] w-4 h-4"
        />
        <span className="text-sm font-medium">Marcar como destaque editorial</span>
      </label>

      {/* Actions */}
      <div className="flex items-center gap-3 pt-2">
        <Button type="submit" loading={pending} size="lg">
          {isEdit ? "Salvar Alterações" : "Criar Evento"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="lg"
          onClick={() => router.push(`/${locale}/admin/events`)}
        >
          Cancelar
        </Button>
      </div>
    </form>
  );
}
