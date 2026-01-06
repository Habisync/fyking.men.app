export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          username: string
          name: string
          avatar: string | null
          bio: string | null
          location: string | null
          latitude: number | null
          longitude: number | null
          is_online: boolean
          last_seen: string
          created_at: string
          updated_at: string
          auth_provider: string | null
          auth_id: string | null
          interests: string[]
          age_range: number | null
          max_distance: number | null
          gender: string | null
          seeking_gender: string | null
          subscription_tier: Database["public"]["Enums"]["subscription_tier"]
          subscription_ends: string | null
        }
        Insert: {
          id?: string
          email: string
          username: string
          name: string
          avatar?: string | null
          bio?: string | null
          location?: string | null
          latitude?: number | null
          longitude?: number | null
          is_online?: boolean
          last_seen?: string
          created_at?: string
          updated_at?: string
          auth_provider?: string | null
          auth_id?: string | null
          interests?: string[]
          age_range?: number | null
          max_distance?: number | null
          gender?: string | null
          seeking_gender?: string | null
          subscription_tier?: Database["public"]["Enums"]["subscription_tier"]
          subscription_ends?: string | null
        }
        Update: {
          id?: string
          email?: string
          username?: string
          name?: string
          avatar?: string | null
          bio?: string | null
          location?: string | null
          latitude?: number | null
          longitude?: number | null
          is_online?: boolean
          last_seen?: string
          created_at?: string
          updated_at?: string
          auth_provider?: string | null
          auth_id?: string | null
          interests?: string[]
          age_range?: number | null
          max_distance?: number | null
          gender?: string | null
          seeking_gender?: string | null
          subscription_tier?: Database["public"]["Enums"]["subscription_tier"]
          subscription_ends?: string | null
        }
        Relationships: []
      }
      conversations: {
        Row: {
          id: string
          created_at: string
          updated_at: string
          last_message_at: string | null
          message_count: number
        }
        Insert: {
          id?: string
          created_at?: string
          updated_at?: string
          last_message_at?: string | null
          message_count?: number
        }
        Update: {
          id?: string
          created_at?: string
          updated_at?: string
          last_message_at?: string | null
          message_count?: number
        }
        Relationships: []
      }
      messages: {
        Row: {
          id: string
          content: string
          message_type: Database["public"]["Enums"]["message_type"]
          media_url: string | null
          sender_id: string
          receiver_id: string
          created_at: string
          edited_at: string | null
          read_at: string | null
          is_ai_generated: boolean
          ai_translation: string | null
          ai_reply_suggestion: string | null
          conversation_id: string | null
        }
        Insert: {
          id?: string
          content: string
          message_type?: Database["public"]["Enums"]["message_type"]
          media_url?: string | null
          sender_id: string
          receiver_id: string
          created_at?: string
          edited_at?: string | null
          read_at?: string | null
          is_ai_generated?: boolean
          ai_translation?: string | null
          ai_reply_suggestion?: string | null
          conversation_id?: string | null
        }
        Update: {
          id?: string
          content?: string
          message_type?: Database["public"]["Enums"]["message_type"]
          media_url?: string | null
          sender_id?: string
          receiver_id?: string
          created_at?: string
          edited_at?: string | null
          read_at?: string | null
          is_ai_generated?: boolean
          ai_translation?: string | null
          ai_reply_suggestion?: string | null
          conversation_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_receiver_id_fkey"
            columns: ["receiver_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          }
        ]
      }
      events: {
        Row: {
          id: string
          title: string
          description: string
          category: Database["public"]["Enums"]["event_category"]
          location: string
          latitude: number
          longitude: number
          address: string | null
          start_time: string
          end_time: string
          max_attendees: number | null
          current_count: number
          price: number | null
          currency: string
          organizer_id: string
          image_url: string | null
          tags: string[]
          is_public: boolean
          requires_approval: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          description: string
          category: Database["public"]["Enums"]["event_category"]
          location: string
          latitude: number
          longitude: number
          address?: string | null
          start_time: string
          end_time: string
          max_attendees?: number | null
          current_count?: number
          price?: number | null
          currency?: string
          organizer_id: string
          image_url?: string | null
          tags?: string[]
          is_public?: boolean
          requires_approval?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          description?: string
          category?: Database["public"]["Enums"]["event_category"]
          location?: string
          latitude?: number
          longitude?: number
          address?: string | null
          start_time?: string
          end_time?: string
          max_attendees?: number | null
          current_count?: number
          price?: number | null
          currency?: string
          organizer_id?: string
          image_url?: string | null
          tags?: string[]
          is_public?: boolean
          requires_approval?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      event_attendees: {
        Row: {
          id: string
          event_id: string
          user_id: string
          status: Database["public"]["Enums"]["attendee_status"]
          created_at: string
        }
        Insert: {
          id?: string
          event_id: string
          user_id: string
          status?: Database["public"]["Enums"]["attendee_status"]
          created_at?: string
        }
        Update: {
          id?: string
          event_id?: string
          user_id?: string
          status?: Database["public"]["Enums"]["attendee_status"]
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_attendees_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_attendees_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      profile_views: {
        Row: {
          id: string
          viewer_id: string
          viewed_id: string
          created_at: string
        }
        Insert: {
          id?: string
          viewer_id: string
          viewed_id: string
          created_at?: string
        }
        Update: {
          id?: string
          viewer_id?: string
          viewed_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_views_viewer_id_fkey"
            columns: ["viewer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_views_viewed_id_fkey"
            columns: ["viewed_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      matches: {
        Row: {
          id: string
          user1_id: string
          user2_id: string
          match_type: Database["public"]["Enums"]["match_type"]
          strength: number
          created_at: string
        }
        Insert: {
          id?: string
          user1_id: string
          user2_id: string
          match_type?: Database["public"]["Enums"]["match_type"]
          strength?: number
          created_at?: string
        }
        Update: {
          id?: string
          user1_id?: string
          user2_id?: string
          match_type?: Database["public"]["Enums"]["match_type"]
          strength?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "matches_user1_id_fkey"
            columns: ["user1_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_user2_id_fkey"
            columns: ["user2_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      blocks: {
        Row: {
          id: string
          blocker_id: string
          blocked_id: string
          reason: string | null
          created_at: string
        }
        Insert: {
          id?: string
          blocker_id: string
          blocked_id: string
          reason?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          blocker_id?: string
          blocked_id?: string
          reason?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      reports: {
        Row: {
          id: string
          reporter_id: string
          reported_id: string
          reason: Database["public"]["Enums"]["report_reason"]
          description: string | null
          status: Database["public"]["Enums"]["report_status"]
          created_at: string
          resolved_at: string | null
        }
        Insert: {
          id?: string
          reporter_id: string
          reported_id: string
          reason: Database["public"]["Enums"]["report_reason"]
          description?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          created_at?: string
          resolved_at?: string | null
        }
        Update: {
          id?: string
          reporter_id?: string
          reported_id?: string
          reason?: Database["public"]["Enums"]["report_reason"]
          description?: string | null
          status?: Database["public"]["Enums"]["report_status"]
          created_at?: string
          resolved_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reported_id_fkey"
            columns: ["reported_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      conversation_participants: {
        Row: {
          conversation_id: string
          user_id: string
        }
        Insert: {
          conversation_id: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      conversation_typing: {
        Row: {
          id: string
          conversation_id: string
          user_id: string
          typing: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          conversation_id: string
          user_id: string
          typing?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          conversation_id?: string
          user_id?: string
          typing?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_typing_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_typing_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: Database["public"]["Enums"]["notification_type"]
          title: string
          message: string
          data: Json | null
          is_read: boolean
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: Database["public"]["Enums"]["notification_type"]
          title: string
          message: string
          data?: Json | null
          is_read?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: Database["public"]["Enums"]["notification_type"]
          title?: string
          message?: string
          data?: Json | null
          is_read?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      user_analytics: {
        Row: {
          id: string
          user_id: string
          event_type: string
          event_data: Json | null
          session_id: string | null
          ip_address: string | null
          user_agent: string | null
          referrer: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          event_type: string
          event_data?: Json | null
          session_id?: string | null
          ip_address?: string | null
          user_agent?: string | null
          referrer?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          event_type?: string
          event_data?: Json | null
          session_id?: string | null
          ip_address?: string | null
          user_agent?: string | null
          referrer?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_analytics_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      track_user_analytics: {
        Args: {
          p_user_id: string
          p_event_type: string
          p_event_data?: Json
          p_session_id?: string
          p_ip_address?: string
          p_user_agent?: string
          p_referrer?: string
        }
        Returns: undefined
      }
      get_user_metrics: {
        Args: {
          p_user_id: string
        }
        Returns: Json
      }
      discover_nearby_users: {
        Args: {
          p_user_id: string
          p_latitude: number
          p_longitude: number
          p_radius_miles?: number
          p_limit?: number
        }
        Returns: {
          user_id: string
          username: string
          name: string
          avatar: string
          distance_miles: number
          match_score: number
        }[]
      }
    }
    Enums: {
      subscription_tier: "FREE" | "PREMIUM" | "VIP"
      message_type: "TEXT" | "IMAGE" | "VIDEO" | "AUDIO" | "LOCATION" | "SYSTEM"
      event_category: "GYM" | "CINEMA" | "MEETUP" | "DRINKS" | "FOOD" | "SPORTS" | "MUSIC" | "ART" | "TECH" | "OUTDOORS" | "TRAVEL" | "OTHER"
      attendee_status: "INTERESTED" | "GOING" | "MAYBE" | "NOT_GOING"
      match_type: "MUTUAL" | "AI_SUGGESTED" | "PROXIMITY" | "INTEREST_BASED"
      report_reason: "INAPPROPRIATE_CONTENT" | "HARASSMENT" | "FAKE_PROFILE" | "SPAM" | "OTHER"
      report_status: "PENDING" | "REVIEWED" | "RESOLVED" | "DISMISSED"
      notification_type: "MATCH" | "MESSAGE" | "PROFILE_VIEW" | "EVENT_REMINDER" | "EVENT_UPDATE" | "SUBSCRIPTION" | "SYSTEM"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
