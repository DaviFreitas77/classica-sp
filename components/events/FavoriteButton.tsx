"use client";

/**
 * FavoriteButton — adds/removes an event from the user's favorites.
 * Shows a login-required modal if the user is not authenticated.
 */

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Heart } from "lucide-react";

interface Props {
  eventId: string;
  initialFavorited: boolean;
  isAuthenticated: boolean;
  locale: string;
}

export default function FavoriteButton({
  eventId,
  initialFavorited,
  isAuthenticated,
  locale,
}: Props) {
  const t = useTranslations("events");
  const tAuth = useTranslations("auth");
  const [favorited, setFavorited] = useState(initialFavorited);
  const [showModal, setShowModal] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!isAuthenticated) {
      setShowModal(true);
      return;
    }
    startTransition(async () => {
      const method = favorited ? "DELETE" : "POST";
      const res = await fetch("/api/favorites", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event_id: eventId }),
      });
      if (res.ok) setFavorited((prev) => !prev);
    });
  }

  return (
    <>
      <button
        onClick={handleClick}
        disabled={isPending}
        aria-label={favorited ? t("unfavorite") : t("favorite")}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
        style={{
          border: "1px solid",
          borderColor: favorited ? "var(--accent-gold)" : "var(--border)",
          color: favorited ? "var(--accent-gold)" : "var(--text-muted)",
          background: "transparent",
        }}
      >
        <Heart
          size={15}
          fill={favorited ? "currentColor" : "none"}
          strokeWidth={2}
        />
        {favorited ? t("favorited") : t("favorite")}
      </button>

      {/* Login modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(0,0,0,0.75)" }}
          onClick={() => setShowModal(false)}
        >
          <div
            className="rounded-xl p-8 max-w-sm w-full text-center"
            style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <Heart size={32} className="mx-auto mb-4" style={{ color: "var(--accent-gold)" }} />
            <h2
              className="text-xl font-semibold mb-2"
              style={{ fontFamily: "var(--font-serif)" }}
            >
              {tAuth("login_required")}
            </h2>
            <p className="mb-6 text-sm" style={{ color: "var(--text-muted)" }}>
              {tAuth("login_to_continue")}
            </p>
            <div className="flex gap-3 justify-center">
              <a
                href={`/${locale}/login`}
                className="inline-flex items-center justify-center px-5 py-2.5 text-sm rounded-lg font-semibold transition-colors"
                style={{
                  background: "var(--accent-gold)",
                  color: "var(--bg-primary)",
                }}
              >
                {tAuth("login_cta")}
              </a>
              <button
                onClick={() => setShowModal(false)}
                className="inline-flex items-center justify-center px-5 py-2.5 text-sm rounded-lg transition-colors cursor-pointer"
                style={{
                  border: "1px solid var(--border)",
                  color: "var(--text-muted)",
                  background: "transparent",
                }}
              >
                {tAuth("close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
