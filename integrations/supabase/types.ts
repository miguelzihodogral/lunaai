export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      access_keys: {
        Row: {
          access_expires_at: string | null
          code: string
          created_at: string
          created_by: string | null
          id: string
          key_type: Database["public"]["Enums"]["access_key_type"]
          note: string | null
          payment_id: string | null
          plan_id: string | null
          redeemed_at: string | null
          redeemed_by: string | null
          redeemed_ip: string | null
          revoked_at: string | null
        }
        ComputedFields: never
        Insert: {
          access_expires_at?: string | null
          code: string
          created_at?: string
          created_by?: string | null
          id?: string
          key_type: Database["public"]["Enums"]["access_key_type"]
          note?: string | null
          payment_id?: string | null
          plan_id?: string | null
          redeemed_at?: string | null
          redeemed_by?: string | null
          redeemed_ip?: string | null
          revoked_at?: string | null
        }
        Update: {
          access_expires_at?: string | null
          code?: string
          created_at?: string
          created_by?: string | null
          id?: string
          key_type?: Database["public"]["Enums"]["access_key_type"]
          note?: string | null
          payment_id?: string | null
          plan_id?: string | null
          redeemed_at?: string | null
          redeemed_by?: string | null
          redeemed_ip?: string | null
          revoked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "access_keys_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_keys_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      account_restrictions: {
        Row: {
          blocked: boolean
          reason: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          blocked?: boolean
          reason?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          blocked?: boolean
          reason?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_restrictions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_audit_logs: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          details: NonNullable<Json>
          id: string
          result: string
          target_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          result: string
          target_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          result?: string
          target_id?: string | null
        }
        Relationships: []
      }
      downloads: {
        Row: {
          brand_name: string | null
          created_at: string
          id: string
          logo_id: string | null
          slot_index: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          brand_name?: string | null
          created_at?: string
          id?: string
          logo_id?: string | null
          slot_index?: number | null
          user_id: string
        }
        Update: {
          brand_name?: string | null
          created_at?: string
          id?: string
          logo_id?: string | null
          slot_index?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "downloads_logo_id_fkey"
            columns: ["logo_id"]
            isOneToOne: false
            referencedRelation: "logos"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          created_at: string
          id: string
          kind: string
          message: string
          page: string | null
          resolved: boolean
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          message: string
          page?: string | null
          resolved?: boolean
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          message?: string
          page?: string | null
          resolved?: boolean
          user_id?: string | null
        }
        Relationships: []
      }
      logos: {
        Row: {
          brand_details: NonNullable<Json>
          brand_name: string
          created_at: string
          id: string
          image_data: string
          industry: string | null
          logo_type: string | null
          palette: string | null
          prompt: string | null
          style: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          brand_details?: NonNullable<Json>
          brand_name: string
          created_at?: string
          id?: string
          image_data: string
          industry?: string | null
          logo_type?: string | null
          palette?: string | null
          prompt?: string | null
          style?: string | null
          user_id: string
        }
        Update: {
          brand_details?: NonNullable<Json>
          brand_name?: string
          created_at?: string
          id?: string
          image_data?: string
          industry?: string | null
          logo_type?: string | null
          palette?: string | null
          prompt?: string | null
          style?: string | null
          user_id?: string
        }
        Relationships: []
      }
      payment_events: {
        Row: {
          event_type: string
          id: string
          payment_id: string | null
          processed_at: string
        }
        ComputedFields: never
        Insert: {
          event_type: string
          id: string
          payment_id?: string | null
          processed_at?: string
        }
        Update: {
          event_type?: string
          id?: string
          payment_id?: string | null
          processed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_events_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          confirmed_at: string | null
          created_at: string
          currency: string
          delivered_at: string | null
          expires_at: string | null
          failure_reason: string | null
          fulfillment_status: string
          id: string
          pix_code: string | null
          plan_id: string
          plan_snapshot: NonNullable<Json>
          price_cents: number
          provider_id: string | null
          qr_image: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          delivered_at?: string | null
          expires_at?: string | null
          failure_reason?: string | null
          fulfillment_status?: string
          id?: string
          pix_code?: string | null
          plan_id: string
          plan_snapshot: NonNullable<Json>
          price_cents: number
          provider_id?: string | null
          qr_image?: string | null
          status?: string
          user_id: string
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string
          currency?: string
          delivered_at?: string | null
          expires_at?: string | null
          failure_reason?: string | null
          fulfillment_status?: string
          id?: string
          pix_code?: string | null
          plan_id?: string
          plan_snapshot?: NonNullable<Json>
          price_cents?: number
          provider_id?: string | null
          qr_image?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          benefits: string[]
          created_at: string
          currency: string
          featured: boolean
          generation_limit: number | null
          id: string
          name: string
          period_count: number
          period_unit: string
          price_cents: number
          published: boolean
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          benefits?: string[]
          created_at?: string
          currency?: string
          featured?: boolean
          generation_limit?: number | null
          id?: string
          name: string
          period_count?: number
          period_unit: string
          price_cents: number
          published?: boolean
          slug: string
          updated_at?: string
        }
        Update: {
          benefits?: string[]
          created_at?: string
          currency?: string
          featured?: boolean
          generation_limit?: number | null
          id?: string
          name?: string
          period_count?: number
          period_unit?: string
          price_cents?: number
          published?: boolean
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          access_expires_at: string | null
          access_key_type: Database["public"]["Enums"]["access_key_type"] | null
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_expires_at?: string | null
          access_key_type?:
            | Database["public"]["Enums"]["access_key_type"]
            | null
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          access_expires_at?: string | null
          access_key_type?:
            | Database["public"]["Enums"]["access_key_type"]
            | null
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      recovery_attempts: {
        Row: {
          created_at: string
          id: string
          identifier_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          identifier_hash: string
        }
        Update: {
          created_at?: string
          id?: string
          identifier_hash?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          expires_at: string | null
          id: string
          lifetime: boolean
          plan_id: string | null
          revoked_at: string | null
          source: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string | null
          id?: string
          lifetime?: boolean
          plan_id?: string | null
          revoked_at?: string | null
          source?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          expires_at?: string | null
          id?: string
          lifetime?: boolean
          plan_id?: string | null
          revoked_at?: string | null
          source?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_messages: {
        Row: {
          attachments: NonNullable<Json>
          body: string
          created_at: string
          id: string
          is_admin: boolean
          sender_id: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          body: string
          created_at?: string
          id?: string
          is_admin?: boolean
          sender_id: string
          ticket_id: string
        }
        Update: {
          attachments?: NonNullable<Json>
          body?: string
          created_at?: string
          id?: string
          is_admin?: boolean
          sender_id?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          closed_at: string | null
          closed_by: string | null
          created_at: string
          id: string
          last_message_at: string
          status: Database["public"]["Enums"]["ticket_status"]
          subject: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string
          id?: string
          last_message_at?: string
          status?: Database["public"]["Enums"]["ticket_status"]
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          closed_at?: string | null
          closed_by?: string | null
          created_at?: string
          id?: string
          last_message_at?: string
          status?: Database["public"]["Enums"]["ticket_status"]
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      access_key_duration: {
        Args: { _type: Database["public"]["Enums"]["access_key_type"] }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      luai_access: { Args: Record<PropertyKey, never>; Returns: Json }
      luai_admin_extend: {
        Args: { _plan_id: string; _user_id: string }
        Returns: boolean
      }
      luai_can_generate: { Args: Record<PropertyKey, never>; Returns: boolean }
      luai_fulfill_payment: {
        Args: {
          _amount: number
          _customer_id: string
          _event_id?: string
          _payment_id: string
          _provider_id: string
          _reference: string
        }
        Returns: Json
      }
      luai_recovery_allowed: { Args: { _hash: string }; Returns: boolean }
      redeem_access_key:
        | { Args: { _code: string; _user_id: string }; Returns: Json }
        | {
            Args: { _code: string; _ip?: string; _user_id: string }
            Returns: Json
          }
    }
    Enums: {
      access_key_type:
        | "test"
        | "weekly"
        | "monthly"
        | "quarterly"
        | "lifetime"
        | "admin"
      app_role: "admin" | "user"
      ticket_status: "open" | "closed"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      access_key_type: [
        "test",
        "weekly",
        "monthly",
        "quarterly",
        "lifetime",
        "admin",
      ],
      app_role: ["admin", "user"],
      ticket_status: ["open", "closed"],
    },
  },
} as const
