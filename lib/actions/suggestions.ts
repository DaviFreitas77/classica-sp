"use server";

/**
 * lib/actions/suggestions.ts
 *
 * Server Action called by the suggest form.
 * 1. Inserts the suggestion into `event_suggestions` (status: pending).
 * 2. Sends a confirmation e-mail to the submitter via Resend.
 *
 * Returns a discriminated union so the client can show a toast.
 */

import { createClient } from "@/lib/supabase/server";

export interface SuggestionFormData {
  title: string;
  venue_name: string;
  contact_email: string;
  description?: string;
  event_date?: string;
  event_url?: string;
}

export type SuggestionResult =
  | { ok: true }
  | { ok: false; error: string };

export async function submitSuggestion(
  data: SuggestionFormData
): Promise<SuggestionResult> {
  const supabase = await createClient();

  // Capture authenticated user if present (optional)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.from("event_suggestions").insert({
    title: data.title,
    venue_name: data.venue_name,
    contact_email: data.contact_email,
    description: data.description || null,
    event_date: data.event_date || null,
    event_url: data.event_url || null,
    user_id: user?.id ?? null,
    status: "pending" as const,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  // Send confirmation e-mail (best-effort — don't fail the submission if email fails)
  try {
    await sendConfirmationEmail(data.contact_email, data.title);
  } catch {
    // Log silently; email failure should not block the user
  }

  return { ok: true };
}

// ─── Resend e-mail ────────────────────────────────────────────────────────────

async function sendConfirmationEmail(to: string, eventTitle: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL ?? "noreply@classicasp.com.br";

  if (!apiKey) return; // skip in dev if key not configured

  const html = `
    <div style="font-family:Georgia,serif;max-width:520px;margin:0 auto;background:#0d0d0d;color:#f0ede6;padding:40px 32px;border-radius:12px;">
      <h1 style="font-size:24px;color:#c9a84c;margin-bottom:8px;">Clássica SP</h1>
      <h2 style="font-size:18px;font-weight:600;margin-bottom:24px;">Sugestão recebida!</h2>
      <p style="margin-bottom:16px;line-height:1.6;color:rgba(240,237,230,0.8);">
        Obrigado por sugerir o evento <strong style="color:#f0ede6;">"${eventTitle}"</strong>.
        Nossa equipe irá analisá-lo e publicá-lo em breve caso seja aprovado.
      </p>
      <p style="margin-bottom:32px;line-height:1.6;color:rgba(240,237,230,0.8);">
        Você receberá uma notificação quando a decisão for tomada.
      </p>
      <a href="${process.env.NEXT_PUBLIC_APP_URL ?? "https://classicasp.com.br"}"
         style="display:inline-block;padding:12px 24px;background:#c9a84c;color:#0d0d0d;border-radius:8px;font-weight:600;text-decoration:none;">
        Ver eventos
      </a>
      <p style="margin-top:40px;font-size:12px;color:#8a8070;">
        © ${new Date().getFullYear()} Clássica SP
      </p>
    </div>
  `;

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to,
      subject: `Sugestão recebida: "${eventTitle}" — Clássica SP`,
      html,
    }),
  });
}
