"use client";

import { usePathname, useRouter } from "next/navigation";

interface LanguageSwitcherProps {
  locale: string;
}

export default function LanguageSwitcher({ locale }: LanguageSwitcherProps) {
  const pathname = usePathname();
  const router = useRouter();

  const toggleLocale = () => {
    const nextLocale = locale === "pt" ? "en" : "pt";
    // Replace the current locale prefix in the pathname
    const newPath = pathname.replace(`/${locale}`, `/${nextLocale}`);
    router.push(newPath);
  };

  return (
    <button
      onClick={toggleLocale}
      className="text-xs font-semibold px-2.5 py-1 rounded-md border transition-colors hover:border-[var(--accent-gold)] hover:text-[var(--accent-gold)]"
      style={{
        borderColor: "var(--border)",
        color: "var(--text-muted)",
      }}
      title={locale === "pt" ? "Switch to English" : "Mudar para Português"}
    >
      {locale === "pt" ? "EN" : "PT"}
    </button>
  );
}
