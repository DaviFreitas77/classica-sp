"use client";

/**
 * SuggestionRow — single suggestion card with approve/reject actions.
 * Approve requires picking a venue from a select.
 */

import { useState, useTransition } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Check, X, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { approveSuggestion, rejectSuggestion } from "@/lib/actions/admin";
import type { EventSuggestion, Venue } from "@/lib/types";

interface Props {
  suggestion: EventSuggestion;
  venues: Venue[];
  isPending: boolean;
}

export default function SuggestionRow({ suggestion: sug, venues, isPending }: Props) {
  const [isPendingTransition, startTransition] = useTransition();
  const [selectedVenue, setSelectedVenue] = useState("");
  const [showVenueSelect, setShowVenueSelect] = useState(false);

  function handleApprove() {
    if (!showVenueSelect) {
      setShowVenueSelect(true);
      return;
    }
    if (!selectedVenue) {
      toast.error("Selecione um local para aprovar.");
      return;
    }
    startTransition(async () => {
      const result = await approveSuggestion(sug.id, selectedVenue);
      if (!result.ok) toast.error(result.error);
      else toast.success("Sugestão aprovada e evento criado!");
    });
  }

  function handleReject() {
    if (!confirm("Rejeitar esta sugestão?")) return;
    startTransition(async () => {
      const result = await rejectSuggestion(sug.id);
      if (!result.ok) toast.error(result.error);
      else toast.success("Sugestão rejeitada.");
    });
  }

  return (
    <div
      className="rounded-xl p-5 flex flex-col gap-3"
      style={{
        background: "var(--bg-card)",
        border: "1px solid var(--border)",
        opacity: isPendingTransition ? 0.5 : 1,
        transition: "opacity 0.15s",
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3
            className="font-semibold text-base"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            {sug.title}
          </h3>
          <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            {sug.venue_name}
            {sug.event_date && (
              <>
                {" · "}
                {format(new Date(sug.event_date), "dd/MM/yyyy", { locale: ptBR })}
              </>
            )}
          </p>
        </div>
        {sug.event_url && (
          <a
            href={sug.event_url}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 p-1.5 rounded transition-colors hover:text-[var(--accent-gold)]"
            style={{ color: "var(--text-muted)" }}
            title="Ver link original"
          >
            <ExternalLink size={14} />
          </a>
        )}
      </div>

      {/* Description */}
      {sug.description && (
        <p
          className="text-sm leading-relaxed line-clamp-3"
          style={{ color: "rgba(240,237,230,0.7)" }}
        >
          {sug.description}
        </p>
      )}

      {/* Meta */}
      <p className="text-xs" style={{ color: "var(--text-muted)" }}>
        Enviado por <span style={{ color: "var(--text-primary)" }}>{sug.contact_email}</span>
        {" · "}
        {format(new Date(sug.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
      </p>

      {/* Actions (pending only) */}
      {isPending && (
        <div className="flex flex-wrap items-center gap-3 pt-1 border-t" style={{ borderColor: "var(--border)" }}>
          {showVenueSelect && (
            <select
              value={selectedVenue}
              onChange={(e) => setSelectedVenue(e.target.value)}
              className="rounded-md px-3 py-1.5 text-sm flex-1 min-w-[180px] focus:outline-none focus:ring-1 focus:ring-[var(--accent-gold)]"
              style={{
                background: "var(--bg-surface)",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
            >
              <option value="">Selecione o local…</option>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={handleApprove}
            disabled={isPendingTransition}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
            style={{ background: "rgba(201,168,76,0.15)", color: "var(--accent-gold)", border: "1px solid rgba(201,168,76,0.3)" }}
          >
            <Check size={13} />
            {showVenueSelect ? "Confirmar aprovação" : "Aprovar"}
          </button>

          <button
            onClick={handleReject}
            disabled={isPendingTransition}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
            style={{ background: "rgba(155,35,53,0.12)", color: "var(--accent-crimson)", border: "1px solid rgba(155,35,53,0.25)" }}
          >
            <X size={13} />
            Rejeitar
          </button>

          {showVenueSelect && (
            <button
              onClick={() => setShowVenueSelect(false)}
              className="text-xs cursor-pointer"
              style={{ color: "var(--text-muted)" }}
            >
              cancelar
            </button>
          )}
        </div>
      )}
    </div>
  );
}
