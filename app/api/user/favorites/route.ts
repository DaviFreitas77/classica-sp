/**
 * GET /api/user/favorites
 *
 * Returns the authenticated user's favorite events, each with the full event
 * and venue data joined.
 *
 * Query params:
 *   page       — 1-based page number (default 1)
 *   page_size  — items per page (default 20, max 100)
 *
 * Response: { data: UserFavorite[], total: number, page: number, pageSize: number }
 */

import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ok, err, parsePagination } from "@/lib/api";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return err("Unauthorized", 401);

  const { page, pageSize, from, to } = parsePagination(req.nextUrl.searchParams);

  const { data, error, count } = await supabase
    .from("user_favorites")
    .select("*, event:events(*, venue:venues(*))", { count: "exact" })
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) return err(error.message, 500);

  return ok({ data: data ?? [], total: count ?? 0, page, pageSize });
}
