/**
 * Admin layout — /[locale]/admin/*
 *
 * Server component: verifies role === 'admin' before rendering any admin page.
 * Wraps children in a two-column layout: sidebar nav + main content area.
 */

import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { LayoutDashboard, CalendarDays, MessageSquarePlus } from "lucide-react";

interface Props {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/events", label: "Eventos", icon: CalendarDays },
  { href: "/admin/suggestions", label: "Sugestões", icon: MessageSquarePlus },
];

export default async function AdminLayout({ children, params }: Props) {
  const { locale } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.user_metadata?.role !== "admin") {
    redirect(`/${locale}`);
  }

  return (
    <div className="flex min-h-[calc(100vh-4rem)]">
      {/* Sidebar */}
      <aside
        className="hidden md:flex flex-col w-56 shrink-0 border-r py-6 px-3 gap-1"
        style={{ background: "var(--bg-surface)", borderColor: "var(--border)" }}
      >
        <p
          className="px-3 pb-3 text-xs font-semibold uppercase tracking-widest"
          style={{ color: "var(--text-muted)" }}
        >
          Admin
        </p>

        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={`/${locale}${href}`}
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors hover:bg-[var(--bg-card)] hover:text-[var(--accent-gold)]"
            style={{ color: "var(--text-muted)" }}
          >
            <Icon size={15} />
            {label}
          </Link>
        ))}

        <div
          className="mt-auto pt-4 border-t"
          style={{ borderColor: "var(--border)" }}
        >
          <RunScraperButton />
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 p-6 md:p-8">
        {children}
      </main>
    </div>
  );
}

// ─── Run Scraper button (client island) ───────────────────────────────────────

function RunScraperButton() {
  return <RunScraperButtonClient />;
}

import RunScraperButtonClient from "./RunScraperButtonClient";
