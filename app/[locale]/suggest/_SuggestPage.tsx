"use client";

/**
 * _SuggestPage — client form component for the suggest page.
 * Separated from page.tsx so generateMetadata can be a Server Component export.
 */

import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { useState } from "react";
import { CheckCircle, Send } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { submitSuggestion } from "@/lib/actions/suggestions";

// ─── Zod schema (mirrors server-side validation) ─────────────────────────────

const schema = z.object({
  title: z.string().min(2, "Mínimo 2 caracteres").max(200),
  venue_name: z.string().min(2, "Mínimo 2 caracteres").max(200),
  contact_email: z.string().email("E-mail inválido"),
  description: z.string().max(2000).optional(),
  event_date: z.string().optional(),
  event_url: z.string().url("URL inválida").optional().or(z.literal("")),
});

type FormValues = z.infer<typeof schema>;

// ─── Component ────────────────────────────────────────────────────────────────

export default function SuggestPage() {
  const t = useTranslations("suggest");
  const { locale } = useParams<{ locale: string }>();
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(values: FormValues) {
    const result = await submitSuggestion({
      title: values.title,
      venue_name: values.venue_name,
      contact_email: values.contact_email,
      description: values.description || undefined,
      event_date: values.event_date || undefined,
      event_url: values.event_url || undefined,
    });

    if (result.ok) {
      toast.success(t("success"));
      setSubmitted(true);
      reset();
    } else {
      toast.error(t("error"));
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
      {/* Page header */}
      <div className="mb-8">
        <h1
          className="text-3xl font-bold mb-2"
          style={{ fontFamily: "var(--font-serif)", color: "var(--accent-gold)" }}
        >
          {t("title")}
        </h1>
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          {t("subtitle")}
        </p>
      </div>

      {/* Success state */}
      {submitted && (
        <div
          className="mb-6 flex items-start gap-3 rounded-xl p-5"
          style={{
            background: "rgba(201,168,76,0.08)",
            border: "1px solid rgba(201,168,76,0.3)",
          }}
        >
          <CheckCircle
            size={20}
            className="shrink-0 mt-0.5"
            style={{ color: "var(--accent-gold)" }}
          />
          <div>
            <p
              className="text-sm font-medium"
              style={{ color: "var(--accent-gold)" }}
            >
              {t("success")}
            </p>
            <button
              onClick={() => setSubmitted(false)}
              className="mt-2 text-xs underline cursor-pointer"
              style={{ color: "var(--text-muted)" }}
            >
              {locale === "pt" ? "Enviar outra sugestão" : "Submit another suggestion"}
            </button>
          </div>
        </div>
      )}

      {/* Form */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="rounded-2xl p-6 sm:p-8 flex flex-col gap-5"
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border)",
        }}
        noValidate
      >
        {/* Title */}
        <Input
          id="title"
          label={t("field_title")}
          placeholder={locale === "pt" ? "Ex.: Concerto de Abertura da Temporada" : "E.g.: Season Opening Concert"}
          error={errors.title?.message}
          {...register("title")}
        />

        {/* Venue */}
        <Input
          id="venue_name"
          label={t("field_venue")}
          placeholder={locale === "pt" ? "Ex.: Sala São Paulo" : "E.g.: Sala São Paulo"}
          error={errors.venue_name?.message}
          {...register("venue_name")}
        />

        {/* Description */}
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="description"
            className="text-sm font-medium"
            style={{ color: "var(--text-primary)" }}
          >
            {t("field_description")}
            <span className="ml-1 text-xs font-normal" style={{ color: "var(--text-muted)" }}>
              ({locale === "pt" ? "opcional" : "optional"})
            </span>
          </label>
          <textarea
            id="description"
            rows={4}
            placeholder={
              locale === "pt"
                ? "Descreva o evento com detalhes relevantes…"
                : "Describe the event with relevant details…"
            }
            className="w-full rounded-lg border px-4 py-2.5 text-sm resize-none focus:outline-none focus:ring-2 transition-all"
            style={{
              background: "var(--bg-card)",
              borderColor: errors.description ? "var(--accent-crimson)" : "var(--border)",
              color: "var(--text-primary)",
            }}
            {...register("description")}
          />
          {errors.description && (
            <p className="text-xs" style={{ color: "var(--accent-crimson)" }}>
              {errors.description.message}
            </p>
          )}
        </div>

        {/* Date + URL side by side on md+ */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <Input
            id="event_date"
            type="date"
            label={t("field_date")}
            error={errors.event_date?.message}
            style={{ colorScheme: "dark" } as React.CSSProperties}
            {...register("event_date")}
          />
          <Input
            id="event_url"
            type="url"
            label={t("field_url")}
            placeholder="https://…"
            error={errors.event_url?.message}
            {...register("event_url")}
          />
        </div>

        {/* Contact e-mail */}
        <Input
          id="contact_email"
          type="email"
          label={t("field_email")}
          placeholder="seu@email.com"
          error={errors.contact_email?.message}
          autoComplete="email"
          {...register("contact_email")}
        />

        {/* Submit */}
        <Button
          type="submit"
          size="lg"
          loading={isSubmitting}
          className="w-full mt-2 gap-2"
        >
          <Send size={15} />
          {t("submit")}
        </Button>
      </form>
    </div>
  );
}
