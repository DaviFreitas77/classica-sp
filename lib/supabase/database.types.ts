/**
 * Tipos gerados para o banco Supabase.
 * Em produção, regenere com:
 *   npx supabase gen types typescript --project-id <project-id> > lib/supabase/database.types.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type EventSource = "scraper" | "manual";
export type SuggestionStatus = "pending" | "approved" | "rejected";

export interface Database {
  public: {
    Tables: {
      venues: {
        Row: {
          id: string;
          name: string;
          address: string | null;
          city: string;
          website_url: string | null;
          logo_url: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          address?: string | null;
          city?: string;
          website_url?: string | null;
          logo_url?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          address?: string | null;
          city?: string;
          website_url?: string | null;
          logo_url?: string | null;
        };
        Relationships: [];
      };
      events: {
        Row: {
          id: string;
          title_pt: string;
          title_en: string | null;
          description_pt: string | null;
          description_en: string | null;
          venue_id: string;
          start_at: string;
          end_at: string | null;
          image_url: string | null;
          ticket_url: string | null;
          is_featured: boolean;
          source: EventSource;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title_pt: string;
          title_en?: string | null;
          description_pt?: string | null;
          description_en?: string | null;
          venue_id: string;
          start_at: string;
          end_at?: string | null;
          image_url?: string | null;
          ticket_url?: string | null;
          is_featured?: boolean;
          source?: EventSource;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title_pt?: string;
          title_en?: string | null;
          description_pt?: string | null;
          description_en?: string | null;
          venue_id?: string;
          start_at?: string;
          end_at?: string | null;
          image_url?: string | null;
          ticket_url?: string | null;
          is_featured?: boolean;
          source?: EventSource;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "events_venue_id_fkey";
            columns: ["venue_id"];
            isOneToOne: false;
            referencedRelation: "venues";
            referencedColumns: ["id"];
          }
        ];
      };
      event_suggestions: {
        Row: {
          id: string;
          user_id: string | null;
          title: string;
          description: string | null;
          venue_name: string;
          event_date: string | null;
          event_url: string | null;
          contact_email: string;
          status: SuggestionStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          title: string;
          description?: string | null;
          venue_name: string;
          event_date?: string | null;
          event_url?: string | null;
          contact_email: string;
          status?: SuggestionStatus;
          created_at?: string;
        };
        Update: {
          status?: SuggestionStatus;
        };
        Relationships: [];
      };
      user_favorites: {
        Row: {
          user_id: string;
          event_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          event_id: string;
          created_at?: string;
        };
        Update: Record<string, never>;
        Relationships: [
          {
            foreignKeyName: "user_favorites_event_id_fkey";
            columns: ["event_id"];
            isOneToOne: false;
            referencedRelation: "events";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      event_source: EventSource;
      suggestion_status: SuggestionStatus;
    };
  };
}
