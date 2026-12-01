/**
 * POST /api/suggestions
 *
 * Submits a public event suggestion.
 * If the caller is authenticated the user_id is captured from the session;
 * anonymous submissions are allowed (user_id = null).
 *
 * Body (JSON):
 *   title          string  required
 *   venue_name     string  required
 *   contact_email  string  required (valid email)
 *   description    string  optional
 *   event_date     string  optional (ISO date)
 *   event_url      string  optional (URL)
 */

import { NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { ok, err, validationError } from "@/lib/api";

export const runtime = "nodejs";

const SuggestionSchema = z.object({
  title: z.string().min(2).max(200),
  venue_name: z.string().min(2).max(200),
  contact_email: z.string().email(),
  description: z.string().max(2000).optional(),
  event_date: z.string().date().optional(),
  event_url: z.string().url().optional(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body", 400);
  }

  const parsed = SuggestionSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();

  // Capture user_id if the caller is authenticated (optional)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: d } = parsed;

  const { data, error } = await supabase
    .from("event_suggestions")
    .insert({
      title: d.title,
      venue_name: d.venue_name,
      contact_email: d.contact_email,
      description: d.description ?? null,
      event_date: d.event_date ?? null,
      event_url: d.event_url ?? null,
      user_id: user?.id ?? null,
      status: "pending" as const,
    })
    .select()
    .single();

  if (error) return err(error.message, 500);

  return ok(data, 201);
}
