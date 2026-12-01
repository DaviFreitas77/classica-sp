/**
 * POST   /api/favorites  — add event to favorites
 * DELETE /api/favorites  — remove event from favorites
 *
 * Both require an authenticated session.
 *
 * Body (JSON):
 *   event_id  string  required (UUID)
 */

import { NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { ok, err, validationError } from "@/lib/api";

export const runtime = "nodejs";

const BodySchema = z.object({
  event_id: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body", 400);
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err("Unauthorized", 401);

  const { error } = await supabase
    .from("user_favorites")
    .insert({ user_id: user.id, event_id: parsed.data.event_id });

  if (error) {
    // 23505 = unique_violation (already favorited)
    if (error.code === "23505") return err("Already in favorites", 409);
    return err(error.message, 500);
  }

  return ok({ ok: true }, 201);
}

export async function DELETE(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return err("Invalid JSON body", 400);
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return err("Unauthorized", 401);

  const { error } = await supabase
    .from("user_favorites")
    .delete()
    .eq("user_id", user.id)
    .eq("event_id", parsed.data.event_id);

  if (error) return err(error.message, 500);

  return ok({ ok: true });
}
