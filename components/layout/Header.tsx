import { createClient } from "@/lib/supabase/server";
import { getTranslations } from "next-intl/server";
import Link from "next/link";
import { signOut } from "@/lib/actions/auth";
import { Button } from "@/components/ui/Button";
import LanguageSwitcher from "./LanguageSwitcher";

interface HeaderProps {
  locale: string;
}

export default async function Header({ locale }: HeaderProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const t = await getTranslations("nav");

  return (
    <header
      className="sticky top-0 z-50 w-full border-b"
      style={{ background: "var(--bg-surface)", borderColor: "var(--border)" }}
    >
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link
          href={`/${locale}`}
          className="text-xl font-bold tracking-tight shrink-0"
          style={{ fontFamily: "var(--font-serif)", color: "var(--accent-gold)" }}
        >
          Clássica SP
        </Link>

        {/* Nav links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          <Link
            href={`/${locale}`}
            className="transition-colors hover:text-[var(--accent-gold)]"
            style={{ color: "var(--text-muted)" }}
          >
            {t("home")}
          </Link>
          <Link
            href={`/${locale}/events`}
            className="transition-colors hover:text-[var(--accent-gold)]"
            style={{ color: "var(--text-muted)" }}
          >
            {t("events")}
          </Link>
          <Link
            href={`/${locale}/suggest`}
            className="transition-colors hover:text-[var(--accent-gold)]"
            style={{ color: "var(--text-muted)" }}
          >
            {t("suggest")}
          </Link>
          {user?.user_metadata?.role === "admin" && (
            <Link
              href={`/${locale}/admin`}
              className="transition-colors hover:text-[var(--accent-gold)]"
              style={{ color: "var(--text-muted)" }}
            >
              {t("admin")}
            </Link>
          )}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-3">
          <LanguageSwitcher locale={locale} />

          {user ? (
            <div className="flex items-center gap-3">
              <Link href={`/${locale}/profile`}>
                <Button variant="ghost" size="sm">
                  {t("profile")}
                </Button>
              </Link>
              <form action={signOut}>
                <Button variant="secondary" size="sm" type="submit">
                  {t("logout")}
                </Button>
              </form>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href={`/${locale}/login`}>
                <Button variant="ghost" size="sm">
                  {t("login")}
                </Button>
              </Link>
              <Link href={`/${locale}/register`}>
                <Button size="sm">{t("register")}</Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
