import { createClient } from "@/lib/supabase/server";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { Event, Venue } from "@/lib/types";
import Link from "next/link";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type FavoriteWithEvent = {
  event_id: string;
  user_id: string;
  created_at: string;
  event: (Event & { venue: Venue | null }) | null;
};

export const metadata: Metadata = { title: "Meu Perfil" };

type Props = { params: Promise<{ locale: string }> };

export default async function ProfilePage({ params }: Props) {
  const { locale } = await params;
  const supabase = await createClient();
  const t = await getTranslations("profile");

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/${locale}/login`);

  // Fetch favorites with event and venue joined
  const { data: favoritesRaw } = await supabase
    .from("user_favorites")
    .select("*, event:events(*, venue:venues(*))")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const favorites = (favoritesRaw ?? []) as FavoriteWithEvent[];

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      {/* Header */}
      <div className="mb-10">
        <h1
          className="text-3xl font-bold mb-1"
          style={{ fontFamily: "var(--font-serif)", color: "var(--accent-gold)" }}
        >
          {t("title")}
        </h1>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          {user.email}
        </p>
      </div>

      {/* Favorites */}
      <section>
        <h2
          className="text-xl font-semibold mb-6"
          style={{ fontFamily: "var(--font-serif)" }}
        >
          {t("favorites")}
        </h2>

        {favorites.length === 0 ? (
          <p style={{ color: "var(--text-muted)" }}>{t("no_favorites")}</p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {favorites.map((fav) => {
              const event = fav.event;
              if (!event) return null;
              const title = locale === "pt" ? event.title_pt : (event.title_en ?? event.title_pt);
              const dateStr = format(new Date(event.start_at), "d 'de' MMMM 'de' yyyy", {
                locale: ptBR,
              });

              return (
                <li
                  key={fav.event_id}
                  className="rounded-xl border p-4 flex flex-col gap-2 hover:border-[var(--accent-gold)] transition-colors"
                  style={{ background: "var(--bg-card)", borderColor: "var(--border)" }}
                >
                  <Link href={`/${locale}/events/${event.id}`}>
                    <h3
                      className="font-semibold text-sm leading-snug hover:text-[var(--accent-gold)] transition-colors"
                      style={{ fontFamily: "var(--font-serif)" }}
                    >
                      {title}
                    </h3>
                  </Link>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {event.venue?.name ?? "—"} · {dateStr}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
