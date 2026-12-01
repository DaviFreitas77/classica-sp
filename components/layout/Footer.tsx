import { getTranslations } from "next-intl/server";
import Link from "next/link";

interface FooterProps {
  locale: string;
}

export default async function Footer({ locale }: FooterProps) {
  const t = await getTranslations("footer");

  return (
    <footer
      className="mt-auto border-t py-8"
      style={{ borderColor: "var(--border)", background: "var(--bg-surface)" }}
    >
      <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4 text-sm">
        <div className="flex flex-col md:flex-row items-center gap-1 md:gap-2">
          <span
            className="font-bold"
            style={{ fontFamily: "var(--font-serif)", color: "var(--accent-gold)" }}
          >
            Clássica SP
          </span>
          <span style={{ color: "var(--text-muted)" }}>— {t("tagline")}</span>
        </div>

        <nav className="flex items-center gap-6" style={{ color: "var(--text-muted)" }}>
          <Link href={`/${locale}/events`} className="hover:text-[var(--accent-gold)] transition-colors">
            {locale === "pt" ? "Eventos" : "Events"}
          </Link>
          <Link href={`/${locale}/suggest`} className="hover:text-[var(--accent-gold)] transition-colors">
            {locale === "pt" ? "Sugerir" : "Suggest"}
          </Link>
        </nav>

        <p style={{ color: "var(--text-muted)" }}>
          © {new Date().getFullYear()} Clássica SP. {t("rights")}
        </p>
      </div>
    </footer>
  );
}
