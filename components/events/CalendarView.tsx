"use client";

/**
 * CalendarView — renders a month grid with dots on days that have events.
 * Clicking a day navigates to the events listing filtered by that date.
 * Client component (uses useState for month navigation).
 */

import { useState } from "react";
import {
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  getDay,
  isSameDay,
  isSameMonth,
  format,
  addMonths,
  subMonths,
} from "date-fns";
import { ptBR, enUS } from "date-fns/locale";
import { useTranslations } from "next-intl";
import { useRouter, usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Event } from "@/lib/types";

interface Props {
  events: Event[];
  locale: string;
}

const DOW_LABELS_PT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const DOW_LABELS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function CalendarView({ events, locale }: Props) {
  const t = useTranslations("events");
  const router = useRouter();
  const pathname = usePathname();
  const [current, setCurrent] = useState(() => startOfMonth(new Date()));

  const dateFnsLocale = locale === "pt" ? ptBR : enUS;
  const dowLabels = locale === "pt" ? DOW_LABELS_PT : DOW_LABELS_EN;

  const monthStart = startOfMonth(current);
  const monthEnd = endOfMonth(current);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Leading blank cells for the first week
  const leadingBlanks = getDay(monthStart); // 0 = Sunday

  // Set of date strings (yyyy-MM-dd) that have events
  const eventDates = new Set(
    events.map((e) => format(new Date(e.start_at), "yyyy-MM-dd"))
  );

  function handleDayClick(day: Date) {
    const dateStr = format(day, "yyyy-MM-dd");
    router.push(`${pathname}?date_from=${dateStr}&date_to=${dateStr}`);
  }

  return (
    <section>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold" style={{ fontFamily: "var(--font-serif)" }}>
          {t("calendar_title")}
        </h3>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setCurrent((d) => subMonths(d, 1))}
            aria-label={t("calendar_prev")}
            className="p-1.5 rounded-md transition-colors cursor-pointer hover:text-[var(--accent-gold)]"
            style={{ color: "var(--text-muted)" }}
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-sm font-medium min-w-[120px] text-center capitalize">
            {format(current, "MMMM yyyy", { locale: dateFnsLocale })}
          </span>
          <button
            onClick={() => setCurrent((d) => addMonths(d, 1))}
            aria-label={t("calendar_next")}
            className="p-1.5 rounded-md transition-colors cursor-pointer hover:text-[var(--accent-gold)]"
            style={{ color: "var(--text-muted)" }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Grid */}
      <div
        className="rounded-xl overflow-hidden"
        style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}
      >
        {/* Day-of-week header */}
        <div className="grid grid-cols-7">
          {dowLabels.map((label) => (
            <div
              key={label}
              className="py-2 text-center text-xs font-medium"
              style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--border)" }}
            >
              {label}
            </div>
          ))}
        </div>

        {/* Days */}
        <div className="grid grid-cols-7">
          {/* Leading blank cells */}
          {Array.from({ length: leadingBlanks }).map((_, i) => (
            <div key={`blank-${i}`} className="aspect-square" />
          ))}

          {days.map((day) => {
            const dateStr = format(day, "yyyy-MM-dd");
            const hasEvent = eventDates.has(dateStr);
            const isToday = isSameDay(day, new Date());
            const inMonth = isSameMonth(day, current);

            return (
              <button
                key={dateStr}
                onClick={() => handleDayClick(day)}
                className="relative aspect-square flex flex-col items-center justify-center gap-0.5 text-sm transition-colors cursor-pointer"
                style={{
                  color: inMonth ? "var(--text-primary)" : "var(--text-muted)",
                  fontWeight: isToday ? "600" : undefined,
                  background: isToday ? "rgba(201,168,76,0.1)" : undefined,
                  borderRadius: "0",
                }}
                title={hasEvent ? `${format(day, "d MMM", { locale: dateFnsLocale })}` : undefined}
              >
                <span>{format(day, "d")}</span>
                {hasEvent && (
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ background: "var(--accent-gold)" }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
