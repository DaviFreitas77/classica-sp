"use client";

import { resetPassword } from "@/lib/actions/auth";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

type State = { error?: string; success?: boolean } | undefined;

export default function ResetPasswordForm() {
  const t = useTranslations("auth");
  const { locale } = useParams<{ locale: string }>();
  const [state, action, pending] = useActionState(resetPassword, undefined);

  return (
    <div
      className="w-full max-w-sm mx-auto rounded-2xl border p-8 flex flex-col gap-6"
      style={{ background: "var(--bg-surface)", borderColor: "var(--border)" }}
    >
      <h1
        className="text-2xl font-bold text-center"
        style={{ fontFamily: "var(--font-serif)", color: "var(--accent-gold)" }}
      >
        {t("forgot_password")}
      </h1>

      {state?.success ? (
        <p className="text-sm text-center" style={{ color: "var(--text-primary)" }}>
          Enviamos um link de recuperação para o seu e-mail.
        </p>
      ) : (
        <form action={action} className="flex flex-col gap-4">
          <Input
            id="email"
            name="email"
            type="email"
            label={t("email")}
            placeholder="seu@email.com"
            required
            autoComplete="email"
          />

          {state?.error && (
            <p className="text-sm" style={{ color: "var(--accent-crimson)" }}>
              {state.error}
            </p>
          )}

          <Button type="submit" size="lg" loading={pending} className="w-full mt-2">
            Enviar link de recuperação
          </Button>
        </form>
      )}

      <p className="text-sm text-center" style={{ color: "var(--text-muted)" }}>
        <Link
          href={`/${locale}/login`}
          className="hover:underline"
          style={{ color: "var(--accent-gold)" }}
        >
          ← Voltar ao login
        </Link>
      </p>
    </div>
  );
}
