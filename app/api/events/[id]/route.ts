/**
 * GET /api/events/[id]
 *
 * Returns a single event with its venue joined.
 * 404 when the event does not exist or RLS hides it.
 */

import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ok, err } from "@/lib/api";

export const runtime = "nodejs";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const supabase = await createClient();

  const { data, error } = await supabase
    .from("events")
    .select("*, venue:venues(*)")
    .eq("id", id)
    .single();

  if (error) {
    if (error.code === "PGRST116") return err("Event not found", 404);
    return err(error.message, 500);
  }

  return ok(data);
}
