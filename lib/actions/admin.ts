"use server";

/**
 * lib/actions/admin.ts
 *
 * Server Actions for admin panel mutations.
 * All actions verify role === 'admin' before proceeding.
 * All writes use the service-role admin client (bypasses RLS).
 */

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, createAdminClient } from "@/lib/supabase/server";

// ─── Auth guard ───────────────────────────────────────────────────────────────

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.user_metadata?.role !== "admin") {
    redirect("/pt");
  }
  return user;
}

// ─── Result type ──────────────────────────────────────────────────────────────

export type ActionResult =
  | { ok: true; id?: string }
  | { ok: false; error: string };

// ─── Events ───────────────────────────────────────────────────────────────────

export async function createEvent(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  await requireAdmin();
  const admin = await createAdminClient();

  const title_pt = formData.get("title_pt") as string;
  const title_en = (formData.get("title_en") as string) || null;
  const description_pt = (formData.get("description_pt") as string) || null;
  const description_en = (formData.get("description_en") as string) || null;
  const venue_id = formData.get("venue_id") as string;
  const start_at = formData.get("start_at") as string;
  const end_at = (formData.get("end_at") as string) || null;
  const ticket_url = (formData.get("ticket_url") as string) || null;
  const is_featured = formData.get("is_featured") === "true";
  const imageFile = formData.get("image") as File | null;

  if (!title_pt || !venue_id || !start_at) {
    return { ok: false, error: "Campos obrigatórios faltando." };
  }

  let image_url: string | null = null;
  if (imageFile && imageFile.size > 0) {
    const uploadResult = await uploadEventImage(imageFile);
    if (!uploadResult.ok) return { ok: false, error: uploadResult.error };
    image_url = uploadResult.url;
  }

  const { data, error } = await admin
    .from("events")
    .insert({
      title_pt,
      title_en,
      description_pt,
      description_en,
      venue_id,
      start_at,
      end_at,
      image_url,
      ticket_url,
      is_featured,
      source: "manual" as const,
    })
    .select("id")
    .single();

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true, id: data.id };
}

export async function updateEvent(
  _prev: ActionResult | undefined,
  formData: FormData
): Promise<ActionResult> {
  await requireAdmin();
  const admin = await createAdminClient();

  const id = formData.get("id") as string;
  if (!id) return { ok: false, error: "ID do evento faltando." };

  const title_pt = formData.get("title_pt") as string;
  const title_en = (formData.get("title_en") as string) || null;
  const description_pt = (formData.get("description_pt") as string) || null;
  const description_en = (formData.get("description_en") as string) || null;
  const venue_id = formData.get("venue_id") as string;
  const start_at = formData.get("start_at") as string;
  const end_at = (formData.get("end_at") as string) || null;
  const ticket_url = (formData.get("ticket_url") as string) || null;
  const is_featured = formData.get("is_featured") === "true";
  const imageFile = formData.get("image") as File | null;

  // Fetch current image_url to preserve it if no new file uploaded
  const { data: existing } = await admin
    .from("events")
    .select("image_url")
    .eq("id", id)
    .single();

  let image_url = existing?.image_url ?? null;
  if (imageFile && imageFile.size > 0) {
    const uploadResult = await uploadEventImage(imageFile);
    if (!uploadResult.ok) return { ok: false, error: uploadResult.error };
    image_url = uploadResult.url;
  }

  const { error } = await admin.from("events").update({
    title_pt,
    title_en,
    description_pt,
    description_en,
    venue_id,
    start_at,
    end_at,
    image_url,
    ticket_url,
    is_featured,
  }).eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true, id };
}

export async function deleteEvent(id: string): Promise<ActionResult> {
  await requireAdmin();
  const admin = await createAdminClient();

  const { error } = await admin.from("events").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function toggleFeatured(
  id: string,
  currentValue: boolean
): Promise<ActionResult> {
  await requireAdmin();
  const admin = await createAdminClient();

  const { error } = await admin
    .from("events")
    .update({ is_featured: !currentValue })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

// ─── Suggestions ──────────────────────────────────────────────────────────────

export async function approveSuggestion(
  suggestionId: string,
  venueId: string
): Promise<ActionResult> {
  await requireAdmin();
  const admin = await createAdminClient();

  // Load the suggestion
  const { data: sug, error: sugErr } = await admin
    .from("event_suggestions")
    .select("*")
    .eq("id", suggestionId)
    .single();

  if (sugErr || !sug) return { ok: false, error: "Sugestão não encontrada." };

  // Create the event from suggestion data
  const start_at = sug.event_date
    ? `${sug.event_date}T20:00:00-03:00`
    : new Date().toISOString();

  const { data: newEvent, error: eventErr } = await admin
    .from("events")
    .insert({
      title_pt: sug.title,
      description_pt: sug.description ?? null,
      venue_id: venueId,
      start_at,
      ticket_url: sug.event_url ?? null,
      is_featured: false,
      source: "manual" as const,
    })
    .select("id")
    .single();

  if (eventErr) return { ok: false, error: eventErr.message };

  // Mark suggestion as approved
  await admin
    .from("event_suggestions")
    .update({ status: "approved" as const })
    .eq("id", suggestionId);

  revalidatePath("/", "layout");
  return { ok: true, id: newEvent.id };
}

export async function rejectSuggestion(id: string): Promise<ActionResult> {
  await requireAdmin();
  const admin = await createAdminClient();

  const { error } = await admin
    .from("event_suggestions")
    .update({ status: "rejected" as const })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/", "layout");
  return { ok: true };
}

// ─── Image upload ─────────────────────────────────────────────────────────────

async function uploadEventImage(
  file: File
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const admin = await createAdminClient();

  const ext = file.name.split(".").pop() ?? "jpg";
  const path = `events/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

  const arrayBuffer = await file.arrayBuffer();
  const { error } = await admin.storage
    .from("event-images")
    .upload(path, arrayBuffer, {
      contentType: file.type,
      upsert: false,
    });

  if (error) return { ok: false, error: `Upload failed: ${error.message}` };

  const { data } = admin.storage.from("event-images").getPublicUrl(path);
  return { ok: true, url: data.publicUrl };
}
