/**
 * GET /api/events
 *
 * Query params:
 *   venue       — venue UUID (exact match)
 *   date_from   — ISO date string (inclusive lower bound on start_at)
 *   date_to     — ISO date string (inclusive upper bound on start_at)
 *   featured    — "true" | "false"
 *   page        — 1-based page number (default 1)
 *   page_size   — items per page (default 20, max 100)
 *
 * Response: { data: Event[], total: number, page: number, pageSize: number }
 */

import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ok, err, parsePagination } from "@/lib/api";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const { page, pageSize, from, to } = parsePagination(sp);

  const supabase = await createClient();

  let query = supabase
    .from("events")
    .select("*, venue:venues(*)", { count: "exact" })
    .order("start_at", { ascending: true })
    .range(from, to);

  const venue = sp.get("venue");
  if (venue) query = query.eq("venue_id", venue);

  const dateFrom = sp.get("date_from");
  if (dateFrom) query = query.gte("start_at", dateFrom);

  const dateTo = sp.get("date_to");
  if (dateTo) query = query.lte("start_at", dateTo);

  const featured = sp.get("featured");
  if (featured === "true") query = query.eq("is_featured", true);
  else if (featured === "false") query = query.eq("is_featured", false);

  const { data, error, count } = await query;

  if (error) return err(error.message, 500);

  return ok({ data: data ?? [], total: count ?? 0, page, pageSize });
}
