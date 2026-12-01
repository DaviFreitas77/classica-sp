// Re-export database row types for convenience
export type { EventSource, SuggestionStatus } from "@/lib/supabase/database.types";
import type { Database } from "@/lib/supabase/database.types";

export type Venue = Database["public"]["Tables"]["venues"]["Row"];
export type VenueInsert = Database["public"]["Tables"]["venues"]["Insert"];

export type Event = Database["public"]["Tables"]["events"]["Row"] & {
  venue?: Venue;
};
export type EventInsert = Database["public"]["Tables"]["events"]["Insert"];
export type EventUpdate = Database["public"]["Tables"]["events"]["Update"];

export type EventSuggestion =
  Database["public"]["Tables"]["event_suggestions"]["Row"];
export type EventSuggestionInsert =
  Database["public"]["Tables"]["event_suggestions"]["Insert"];

export type UserFavorite =
  Database["public"]["Tables"]["user_favorites"]["Row"] & {
    event?: Event;
  };

// ─── API / UI Types ──────────────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ApiError {
  error: string;
  message: string;
}

export interface EventFilters {
  venue?: string;
  date_from?: string;
  date_to?: string;
  featured?: boolean;
  page?: number;
  pageSize?: number;
}
