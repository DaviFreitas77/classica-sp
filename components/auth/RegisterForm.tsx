"use client";

import { signUp, signInWithGoogle } from "@/lib/actions/auth";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

type State = { error?: string } | undefined;

export default function RegisterForm() {
  const t = useTranslations("auth");
  const { locale } = useParams<{ locale: string }>();
  const [state, action, pending] = useActionState(signUp, undefined);

  return (
    <div
      className="w-full max-w-sm mx-auto rounded-2xl border p-8 flex flex-col gap-6"
      style={{ background: "var(--bg-surface)", borderColor: "var(--border)" }}
    >
      <h1
        className="text-2xl font-bold text-center"
        style={{ fontFamily: "var(--font-serif)", color: "var(--accent-gold)" }}
      >
        {t("register_title")}
      </h1>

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
        <Input
          id="password"
          name="password"
          type="password"
          label={t("password")}
          placeholder="••••••••"
          required
          autoComplete="new-password"
          minLength={6}
        />
        <Input
          id="confirm_password"
          name="confirm_password"
          type="password"
          label={t("confirm_password")}
          placeholder="••••••••"
          required
          autoComplete="new-password"
          minLength={6}
        />

        {state?.error && (
          <p className="text-sm text-center" style={{ color: "var(--accent-crimson)" }}>
            {state.error}
          </p>
        )}

        <Button type="submit" size="lg" loading={pending} className="w-full mt-2">
          {t("register_cta")}
        </Button>
      </form>

      <div className="flex items-center gap-3">
        <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
        <span className="text-xs" style={{ color: "var(--text-muted)" }}>
          {t("or_google")}
        </span>
        <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
      </div>

      <form action={() => { signInWithGoogle(locale); }}>
        <Button type="submit" variant="secondary" size="lg" className="w-full">
          <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
            <path
              fill="currentColor"
              d="M21.8 10.2H12v3.6h5.6c-.5 2.6-2.8 4.4-5.6 4.4a6.2 6.2 0 0 1 0-12.4c1.5 0 2.9.5 4 1.4l2.7-2.7A10 10 0 1 0 12 22a10 10 0 0 0 10-10c0-.6-.1-1.2-.2-1.8Z"
            />
          </svg>
          Google
        </Button>
      </form>

      <p className="text-sm text-center" style={{ color: "var(--text-muted)" }}>
        {t("already_account")}{" "}
        <Link
          href={`/${locale}/login`}
          className="font-medium hover:underline"
          style={{ color: "var(--accent-gold)" }}
        >
          {t("login_cta")}
        </Link>
      </p>
    </div>
  );
}
