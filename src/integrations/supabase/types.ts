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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      alert_automation_runs: {
        Row: {
          automation_id: string
          channel: string
          created_at: string
          error_message: string | null
          generated_message: string
          generated_title: string | null
          id: string
          is_test: boolean
          related_item_id: string | null
          related_item_type: string | null
          status: string
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          automation_id: string
          channel?: string
          created_at?: string
          error_message?: string | null
          generated_message: string
          generated_title?: string | null
          id?: string
          is_test?: boolean
          related_item_id?: string | null
          related_item_type?: string | null
          status?: string
          target_user_id?: string | null
        }
        Update: {
          automation_id?: string
          channel?: string
          created_at?: string
          error_message?: string | null
          generated_message?: string
          generated_title?: string | null
          id?: string
          is_test?: boolean
          related_item_id?: string | null
          related_item_type?: string | null
          status?: string
          target_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "alert_automation_runs_automation_id_fkey"
            columns: ["automation_id"]
            isOneToOne: false
            referencedRelation: "alert_automations"
            referencedColumns: ["id"]
          },
        ]
      }
      alert_automations: {
        Row: {
          audience_type: string
          audience_user_id: string | null
          channels: string[]
          config: NonNullable<Json>
          created_at: string
          created_by: string
          description: string | null
          enabled: boolean
          id: string
          last_run_at: string | null
          name: string
          status: string
          template_id: string | null
          trigger_offset_minutes: number
          trigger_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          audience_type?: string
          audience_user_id?: string | null
          channels?: string[]
          config?: NonNullable<Json>
          created_at?: string
          created_by: string
          description?: string | null
          enabled?: boolean
          id?: string
          last_run_at?: string | null
          name: string
          status?: string
          template_id?: string | null
          trigger_offset_minutes?: number
          trigger_type?: string
          updated_at?: string
        }
        Update: {
          audience_type?: string
          audience_user_id?: string | null
          channels?: string[]
          config?: NonNullable<Json>
          created_at?: string
          created_by?: string
          description?: string | null
          enabled?: boolean
          id?: string
          last_run_at?: string | null
          name?: string
          status?: string
          template_id?: string | null
          trigger_offset_minutes?: number
          trigger_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "alert_automations_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "alert_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      alert_history: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          kind: string
          message: string
          priority: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          message: string
          priority?: string
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          message?: string
          priority?: string
          status?: string
          title?: string
        }
        Relationships: []
      }
      alert_templates: {
        Row: {
          created_at: string
          created_by: string
          id: string
          message: string
          name: string
          priority: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          message: string
          name: string
          priority?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          message?: string
          name?: string
          priority?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      alert_whatsapp_logs: {
        Row: {
          alert_id: string | null
          automation_run_id: string | null
          created_at: string
          error_message: string | null
          id: string
          is_test: boolean
          message_body: string
          provider_message_id: string | null
          recipient_name: string | null
          recipient_phone: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          alert_id?: string | null
          automation_run_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          is_test?: boolean
          message_body: string
          provider_message_id?: string | null
          recipient_name?: string | null
          recipient_phone?: string | null
          status: string
        }
        Update: {
          alert_id?: string | null
          automation_run_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          is_test?: boolean
          message_body?: string
          provider_message_id?: string | null
          recipient_name?: string | null
          recipient_phone?: string | null
          status?: string
        }
        Relationships: []
      }
      alert_whatsapp_settings: {
        Row: {
          business_account_id: string | null
          channel_name: string
          created_at: string
          default_group_name: string | null
          default_recipient_type: string
          id: string
          is_active: boolean
          last_error: string | null
          last_test_at: string | null
          phone_number_id: string | null
          phone_number_label: string | null
          simulation_mode: boolean
          status: string
          test_phone_number: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_account_id?: string | null
          channel_name?: string
          created_at?: string
          default_group_name?: string | null
          default_recipient_type?: string
          id?: string
          is_active?: boolean
          last_error?: string | null
          last_test_at?: string | null
          phone_number_id?: string | null
          phone_number_label?: string | null
          simulation_mode?: boolean
          status?: string
          test_phone_number?: string | null
          updated_at?: string
        }
        Update: {
          business_account_id?: string | null
          channel_name?: string
          created_at?: string
          default_group_name?: string | null
          default_recipient_type?: string
          id?: string
          is_active?: boolean
          last_error?: string | null
          last_test_at?: string | null
          phone_number_id?: string | null
          phone_number_label?: string | null
          simulation_mode?: boolean
          status?: string
          test_phone_number?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      app_announcements: {
        Row: {
          created_at: string
          id: string
          message: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          message?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      calendar_sync_state: {
        Row: {
          id: number
          last_import_at: string | null
          sync_token: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: number
          last_import_at?: string | null
          sync_token?: string | null
          updated_at?: string
        }
        Update: {
          id?: number
          last_import_at?: string | null
          sync_token?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      checklist_areas: {
        Row: {
          color: string
          created_at: string
          created_by: string
          description: string | null
          icon: string
          id: string
          is_archived: boolean
          name: string
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          created_by?: string
          description?: string | null
          icon?: string
          id?: string
          is_archived?: boolean
          name: string
          position?: number
          updated_at?: string
        }
        Update: {
          color?: string
          created_at?: string
          created_by?: string
          description?: string | null
          icon?: string
          id?: string
          is_archived?: boolean
          name?: string
          position?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_areas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_categories: {
        Row: {
          area_id: string
          created_at: string
          created_by: string
          description: string | null
          id: string
          is_archived: boolean
          name: string
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          area_id: string
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          is_archived?: boolean
          name: string
          position?: number
          updated_at?: string
        }
        Update: {
          area_id?: string
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          is_archived?: boolean
          name?: string
          position?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_categories_area_id_fkey"
            columns: ["area_id"]
            isOneToOne: false
            referencedRelation: "checklist_areas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_categories_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_task_deletions: {
        Row: {
          checklist_id: string | null
          deleted_at: string
          deleted_by: string
          id: string
          responsible_id: string | null
          task_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          checklist_id?: string | null
          deleted_at?: string
          deleted_by?: string
          id?: string
          responsible_id?: string | null
          task_id: string
          title: string
        }
        Update: {
          checklist_id?: string | null
          deleted_at?: string
          deleted_by?: string
          id?: string
          responsible_id?: string | null
          task_id?: string
          title?: string
        }
        Relationships: []
      }
      checklist_task_history: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          new_values: NonNullable<Json>
          note: string | null
          old_values: NonNullable<Json>
          task_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          new_values?: NonNullable<Json>
          note?: string | null
          old_values?: NonNullable<Json>
          task_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          new_values?: NonNullable<Json>
          note?: string | null
          old_values?: NonNullable<Json>
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_task_history_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_task_history_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "checklist_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_task_supporters: {
        Row: {
          added_by: string
          created_at: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string
          created_at?: string
          task_id: string
          user_id: string
        }
        Update: {
          added_by?: string
          created_at?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_task_supporters_added_by_fkey"
            columns: ["added_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_task_supporters_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "checklist_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_task_supporters_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      checklist_tasks: {
        Row: {
          block_reason:
            | Database["public"]["Enums"]["checklist_block_reason"]
            | null
          block_reason_other: string | null
          checklist_id: string
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string
          delegated_reason: string | null
          description: string | null
          due_at: string | null
          help_requested_from: string | null
          id: string
          is_archived: boolean
          is_recurrence_template: boolean
          needs_help: boolean
          note: string | null
          position: number
          priority: Database["public"]["Enums"]["checklist_priority"]
          recurrence: Database["public"]["Enums"]["checklist_recurrence"]
          recurrence_config: NonNullable<Json>
          recurrence_template_id: string | null
          responsible_id: string
          scheduled_date: string
          scheduled_time: string | null
          status: Database["public"]["Enums"]["checklist_status"]
          time_slots: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          block_reason?:
            | Database["public"]["Enums"]["checklist_block_reason"]
            | null
          block_reason_other?: string | null
          checklist_id: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string
          delegated_reason?: string | null
          description?: string | null
          due_at?: string | null
          help_requested_from?: string | null
          id?: string
          is_archived?: boolean
          is_recurrence_template?: boolean
          needs_help?: boolean
          note?: string | null
          position?: number
          priority?: Database["public"]["Enums"]["checklist_priority"]
          recurrence?: Database["public"]["Enums"]["checklist_recurrence"]
          recurrence_config?: NonNullable<Json>
          recurrence_template_id?: string | null
          responsible_id: string
          scheduled_date?: string
          scheduled_time?: string | null
          status?: Database["public"]["Enums"]["checklist_status"]
          time_slots?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          block_reason?:
            | Database["public"]["Enums"]["checklist_block_reason"]
            | null
          block_reason_other?: string | null
          checklist_id?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string
          delegated_reason?: string | null
          description?: string | null
          due_at?: string | null
          help_requested_from?: string | null
          id?: string
          is_archived?: boolean
          is_recurrence_template?: boolean
          needs_help?: boolean
          note?: string | null
          position?: number
          priority?: Database["public"]["Enums"]["checklist_priority"]
          recurrence?: Database["public"]["Enums"]["checklist_recurrence"]
          recurrence_config?: NonNullable<Json>
          recurrence_template_id?: string | null
          responsible_id?: string
          scheduled_date?: string
          scheduled_time?: string | null
          status?: Database["public"]["Enums"]["checklist_status"]
          time_slots?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "checklist_tasks_checklist_id_fkey"
            columns: ["checklist_id"]
            isOneToOne: false
            referencedRelation: "team_checklists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_tasks_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_tasks_help_requested_from_fkey"
            columns: ["help_requested_from"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_tasks_recurrence_template_id_fkey"
            columns: ["recurrence_template_id"]
            isOneToOne: false
            referencedRelation: "checklist_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checklist_tasks_responsible_id_fkey"
            columns: ["responsible_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          address: string | null
          category: Database["public"]["Enums"]["contact_category"]
          city: string | null
          country: string | null
          created_at: string
          created_by: string | null
          email: string | null
          facebook: string | null
          id: string
          instagram: string | null
          is_favorite: boolean
          name: string
          nickname: string | null
          notes: string | null
          phone: string | null
          photo_url: string | null
          rating: number | null
          state: string | null
          store_type: string | null
          tags: string[]
          tiktok: string | null
          updated_at: string
          updated_by: string | null
          website: string | null
          whatsapp: string | null
          youtube: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category?: Database["public"]["Enums"]["contact_category"]
          city?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          facebook?: string | null
          id?: string
          instagram?: string | null
          is_favorite?: boolean
          name: string
          nickname?: string | null
          notes?: string | null
          phone?: string | null
          photo_url?: string | null
          rating?: number | null
          state?: string | null
          store_type?: string | null
          tags?: string[]
          tiktok?: string | null
          updated_at?: string
          updated_by?: string | null
          website?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Update: {
          address?: string | null
          category?: Database["public"]["Enums"]["contact_category"]
          city?: string | null
          country?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          facebook?: string | null
          id?: string
          instagram?: string | null
          is_favorite?: boolean
          name?: string
          nickname?: string | null
          notes?: string | null
          phone?: string | null
          photo_url?: string | null
          rating?: number | null
          state?: string | null
          store_type?: string | null
          tags?: string[]
          tiktok?: string | null
          updated_at?: string
          updated_by?: string | null
          website?: string | null
          whatsapp?: string | null
          youtube?: string | null
        }
        Relationships: []
      }
      content_ideas: {
        Row: {
          approach: string | null
          archived_at: string | null
          assigned_to: string | null
          audience: string | null
          board_position: number
          board_stage: string
          body: string | null
          content_line_id: string | null
          converted_at: string | null
          converted_post_id: string | null
          created_at: string
          created_by: string
          discarded_at: string | null
          hook: string | null
          id: string
          is_pinned: boolean
          priority: string
          reference_notes: string | null
          source_url: string | null
          status: string
          subcategory_id: string | null
          suggested_date: string | null
          suggested_format: string | null
          suggested_platforms: string[] | null
          tags: string[]
          title: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          approach?: string | null
          archived_at?: string | null
          assigned_to?: string | null
          audience?: string | null
          board_position?: number
          board_stage?: string
          body?: string | null
          content_line_id?: string | null
          converted_at?: string | null
          converted_post_id?: string | null
          created_at?: string
          created_by: string
          discarded_at?: string | null
          hook?: string | null
          id?: string
          is_pinned?: boolean
          priority?: string
          reference_notes?: string | null
          source_url?: string | null
          status?: string
          subcategory_id?: string | null
          suggested_date?: string | null
          suggested_format?: string | null
          suggested_platforms?: string[] | null
          tags?: string[]
          title: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          approach?: string | null
          archived_at?: string | null
          assigned_to?: string | null
          audience?: string | null
          board_position?: number
          board_stage?: string
          body?: string | null
          content_line_id?: string | null
          converted_at?: string | null
          converted_post_id?: string | null
          created_at?: string
          created_by?: string
          discarded_at?: string | null
          hook?: string | null
          id?: string
          is_pinned?: boolean
          priority?: string
          reference_notes?: string | null
          source_url?: string | null
          status?: string
          subcategory_id?: string | null
          suggested_date?: string | null
          suggested_format?: string | null
          suggested_platforms?: string[] | null
          tags?: string[]
          title?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_ideas_content_line_id_fkey"
            columns: ["content_line_id"]
            isOneToOne: false
            referencedRelation: "content_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_ideas_converted_post_id_fkey"
            columns: ["converted_post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_ideas_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "idea_subcategories"
            referencedColumns: ["id"]
          },
        ]
      }
      content_lines: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      conversation_participants: {
        Row: {
          conversation_id: string
          joined_at: string
          last_read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          joined_at?: string
          last_read_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          joined_at?: string
          last_read_at?: string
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
        ]
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string
          last_message_preview: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string
          last_message_preview?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string
          last_message_preview?: string | null
        }
        Relationships: []
      }
      daily_items: {
        Row: {
          blocked_reason: string | null
          completed: boolean
          completed_at: string | null
          completed_by: string | null
          completion_note: string | null
          created_at: string
          data: NonNullable<Json>
          date: string
          id: string
          is_blocked: boolean
          kind: string
          next_action: string | null
          notes: string | null
          owner_id: string | null
          priority: string
          progress: number
          push_pending_sent_at: string | null
          responsible: string | null
          title: string
          unblock_expected_at: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          blocked_reason?: string | null
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          completion_note?: string | null
          created_at?: string
          data?: NonNullable<Json>
          date?: string
          id?: string
          is_blocked?: boolean
          kind: string
          next_action?: string | null
          notes?: string | null
          owner_id?: string | null
          priority?: string
          progress?: number
          push_pending_sent_at?: string | null
          responsible?: string | null
          title: string
          unblock_expected_at?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          blocked_reason?: string | null
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          completion_note?: string | null
          created_at?: string
          data?: NonNullable<Json>
          date?: string
          id?: string
          is_blocked?: boolean
          kind?: string
          next_action?: string | null
          notes?: string | null
          owner_id?: string | null
          priority?: string
          progress?: number
          push_pending_sent_at?: string | null
          responsible?: string | null
          title?: string
          unblock_expected_at?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      equipment: {
        Row: {
          created_at: string
          id: string
          name: string
          notes: string | null
          number: string
          status: string
          subtype: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          number: string
          status?: string
          subtype?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          number?: string
          status?: string
          subtype?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      event_team_equipment: {
        Row: {
          created_at: string
          equipment_id: string
          id: string
          notes: string | null
          returned: boolean
          team_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          equipment_id: string
          id?: string
          notes?: string | null
          returned?: boolean
          team_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          equipment_id?: string
          id?: string
          notes?: string | null
          returned?: boolean
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_team_equipment_equipment_id_fkey"
            columns: ["equipment_id"]
            isOneToOne: false
            referencedRelation: "equipment"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_team_equipment_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "event_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      event_teams: {
        Row: {
          created_at: string
          event_id: string | null
          event_name: string | null
          id: string
          members: string[]
          notes: string | null
          team_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id?: string | null
          event_name?: string | null
          id?: string
          members?: string[]
          notes?: string | null
          team_name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          event_id?: string | null
          event_name?: string | null
          id?: string
          members?: string[]
          notes?: string | null
          team_name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_teams_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          address: string | null
          capacity: number | null
          category: Database["public"]["Enums"]["event_category"]
          city: string | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          cover_url: string | null
          created_at: string
          date: string
          end_date: string | null
          end_time: string | null
          event_url: string | null
          format: Database["public"]["Enums"]["event_format"]
          id: string
          instagram: string | null
          is_free: boolean
          location: string | null
          map_url: string | null
          notes: string | null
          price_info: string | null
          push_upcoming_sent_at: string | null
          state: string | null
          status: Database["public"]["Enums"]["event_status"]
          tags: string[]
          ticket_url: string | null
          time: string | null
          title: string
          updated_at: string
          updated_by: string | null
          venue: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          capacity?: number | null
          category?: Database["public"]["Enums"]["event_category"]
          city?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          cover_url?: string | null
          created_at?: string
          date: string
          end_date?: string | null
          end_time?: string | null
          event_url?: string | null
          format?: Database["public"]["Enums"]["event_format"]
          id?: string
          instagram?: string | null
          is_free?: boolean
          location?: string | null
          map_url?: string | null
          notes?: string | null
          price_info?: string | null
          push_upcoming_sent_at?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["event_status"]
          tags?: string[]
          ticket_url?: string | null
          time?: string | null
          title: string
          updated_at?: string
          updated_by?: string | null
          venue?: string | null
        }
        Update: {
          address?: string | null
          capacity?: number | null
          category?: Database["public"]["Enums"]["event_category"]
          city?: string | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          cover_url?: string | null
          created_at?: string
          date?: string
          end_date?: string | null
          end_time?: string | null
          event_url?: string | null
          format?: Database["public"]["Enums"]["event_format"]
          id?: string
          instagram?: string | null
          is_free?: boolean
          location?: string | null
          map_url?: string | null
          notes?: string | null
          price_info?: string | null
          push_upcoming_sent_at?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["event_status"]
          tags?: string[]
          ticket_url?: string | null
          time?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
          venue?: string | null
        }
        Relationships: []
      }
      guild_progress: {
        Row: {
          completed_posts_count: number
          completed_quests_count: number
          completed_tasks_count: number
          created_at: string
          id: string
          level: number
          total_xp: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_posts_count?: number
          completed_quests_count?: number
          completed_tasks_count?: number
          created_at?: string
          id?: string
          level?: number
          total_xp?: number
          updated_at?: string
        }
        Update: {
          completed_posts_count?: number
          completed_quests_count?: number
          completed_tasks_count?: number
          created_at?: string
          id?: string
          level?: number
          total_xp?: number
          updated_at?: string
        }
        Relationships: []
      }
      guild_tasks: {
        Row: {
          assigned_to: string
          cancelled_at: string | null
          completed_at: string | null
          created_at: string
          created_by: string
          description: string | null
          due_date: string | null
          id: string
          priority: string
          started_at: string | null
          status: string
          title: string
          updated_at: string
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          assigned_to: string
          cancelled_at?: string | null
          completed_at?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          started_at?: string | null
          status?: string
          title: string
          updated_at?: string
          xp_reward?: number
        }
        Update: {
          assigned_to?: string
          cancelled_at?: string | null
          completed_at?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          started_at?: string | null
          status?: string
          title?: string
          updated_at?: string
          xp_reward?: number
        }
        Relationships: [
          {
            foreignKeyName: "guild_tasks_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guild_tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      idea_subcategories: {
        Row: {
          content_line_id: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content_line_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          content_line_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "idea_subcategories_content_line_id_fkey"
            columns: ["content_line_id"]
            isOneToOne: false
            referencedRelation: "content_lines"
            referencedColumns: ["id"]
          },
        ]
      }
      important_links: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          id: string
          label: string
          notes: string | null
          password: string | null
          updated_at: string
          url: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          created_by?: string | null
          id?: string
          label: string
          notes?: string | null
          password?: string | null
          updated_at?: string
          url?: string | null
          username?: string | null
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string
          notes?: string | null
          password?: string | null
          updated_at?: string
          url?: string | null
          username?: string | null
        }
        Relationships: []
      }
      member_registrations: {
        Row: {
          address_city: string | null
          address_complement: string | null
          address_district: string | null
          address_number: string | null
          address_state: string | null
          address_street: string | null
          address_zip: string | null
          birth_date: string | null
          completed_at: string | null
          created_at: string
          email: string | null
          emergency_name: string | null
          emergency_phone: string | null
          full_name: string | null
          instagram: string | null
          nickname: string | null
          phone: string | null
          preferred_name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_city?: string | null
          address_complement?: string | null
          address_district?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          birth_date?: string | null
          completed_at?: string | null
          created_at?: string
          email?: string | null
          emergency_name?: string | null
          emergency_phone?: string | null
          full_name?: string | null
          instagram?: string | null
          nickname?: string | null
          phone?: string | null
          preferred_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address_city?: string | null
          address_complement?: string | null
          address_district?: string | null
          address_number?: string | null
          address_state?: string | null
          address_street?: string | null
          address_zip?: string | null
          birth_date?: string | null
          completed_at?: string | null
          created_at?: string
          email?: string | null
          emergency_name?: string | null
          emergency_phone?: string | null
          full_name?: string | null
          instagram?: string | null
          nickname?: string | null
          phone?: string | null
          preferred_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      member_responsibilities: {
        Row: {
          checked_at: string | null
          checked_by: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          scope: string
          sort_order: number
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string | null
          checked_by?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          scope?: string
          sort_order?: number
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          checked_at?: string | null
          checked_by?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          scope?: string
          sort_order?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          sender_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          created_at: string
          notify_chat_message: boolean
          notify_daily_pending: boolean
          notify_event_upcoming: boolean
          notify_guild_mission: boolean
          notify_post_assigned: boolean
          notify_post_late: boolean
          notify_post_upcoming: boolean
          notify_recording_upcoming: boolean
          notify_review_decided: boolean
          notify_review_submitted: boolean
          notify_task_assigned: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          notify_chat_message?: boolean
          notify_daily_pending?: boolean
          notify_event_upcoming?: boolean
          notify_guild_mission?: boolean
          notify_post_assigned?: boolean
          notify_post_late?: boolean
          notify_post_upcoming?: boolean
          notify_recording_upcoming?: boolean
          notify_review_decided?: boolean
          notify_review_submitted?: boolean
          notify_task_assigned?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          notify_chat_message?: boolean
          notify_daily_pending?: boolean
          notify_event_upcoming?: boolean
          notify_guild_mission?: boolean
          notify_post_assigned?: boolean
          notify_post_late?: boolean
          notify_post_upcoming?: boolean
          notify_recording_upcoming?: boolean
          notify_review_decided?: boolean
          notify_review_submitted?: boolean
          notify_task_assigned?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_recipients: {
        Row: {
          active: boolean
          created_at: string
          email: string
          id: string
          name: string | null
          notify_approval_pending: boolean
          notify_daily_summary: boolean
          notify_deletion: boolean
          notify_new_post: boolean
          notify_reminders: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          email: string
          id?: string
          name?: string | null
          notify_approval_pending?: boolean
          notify_daily_summary?: boolean
          notify_deletion?: boolean
          notify_new_post?: boolean
          notify_reminders?: boolean
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          email?: string
          id?: string
          name?: string | null
          notify_approval_pending?: boolean
          notify_daily_summary?: boolean
          notify_deletion?: boolean
          notify_new_post?: boolean
          notify_reminders?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      operational_activity: {
        Row: {
          actor_id: string | null
          checklist_item_id: string | null
          created_at: string
          daily_item_id: string | null
          event_type: string
          id: string
          metadata: NonNullable<Json>
          post_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          checklist_item_id?: string | null
          created_at?: string
          daily_item_id?: string | null
          event_type: string
          id?: string
          metadata?: NonNullable<Json>
          post_id?: string | null
        }
        Update: {
          actor_id?: string | null
          checklist_item_id?: string | null
          created_at?: string
          daily_item_id?: string | null
          event_type?: string
          id?: string
          metadata?: NonNullable<Json>
          post_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "operational_activity_daily_item_id_fkey"
            columns: ["daily_item_id"]
            isOneToOne: false
            referencedRelation: "daily_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operational_activity_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      operational_checklist_items: {
        Row: {
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string | null
          daily_item_id: string | null
          event_id: string | null
          id: string
          is_completed: boolean
          is_required: boolean
          position: number
          post_id: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          daily_item_id?: string | null
          event_id?: string | null
          id?: string
          is_completed?: boolean
          is_required?: boolean
          position?: number
          post_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string | null
          daily_item_id?: string | null
          event_id?: string | null
          id?: string
          is_completed?: boolean
          is_required?: boolean
          position?: number
          post_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "operational_checklist_items_daily_item_id_fkey"
            columns: ["daily_item_id"]
            isOneToOne: false
            referencedRelation: "daily_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operational_checklist_items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operational_checklist_items_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      operational_comments: {
        Row: {
          body: string
          created_at: string
          created_by: string
          daily_item_id: string | null
          edited_at: string | null
          id: string
          is_deleted: boolean
          post_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          created_by: string
          daily_item_id?: string | null
          edited_at?: string | null
          id?: string
          is_deleted?: boolean
          post_id?: string | null
          updated_at?: string
        }
        Update: {
          body?: string
          created_at?: string
          created_by?: string
          daily_item_id?: string | null
          edited_at?: string | null
          id?: string
          is_deleted?: boolean
          post_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "operational_comments_daily_item_id_fkey"
            columns: ["daily_item_id"]
            isOneToOne: false
            referencedRelation: "daily_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operational_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      operations_mission_history: {
        Row: {
          action: string
          at: string
          diff: Json | null
          id: string
          mission_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          at?: string
          diff?: Json | null
          id?: string
          mission_id: string
          user_id?: string | null
        }
        Update: {
          action?: string
          at?: string
          diff?: Json | null
          id?: string
          mission_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "operations_mission_history_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "operations_missions"
            referencedColumns: ["id"]
          },
        ]
      }
      operations_missions: {
        Row: {
          archived_at: string | null
          category: string | null
          collaborator_ids: string[]
          completed_at: string | null
          completed_by: string | null
          completion_note: string | null
          complexity: Database["public"]["Enums"]["operations_complexity"]
          created_at: string
          created_by: string
          description: string | null
          due_date: string | null
          due_time: string | null
          estimated_effort_min: number | null
          horizon: Database["public"]["Enums"]["operations_horizon"]
          id: string
          owner_id: string | null
          previous_horizon:
            | Database["public"]["Enums"]["operations_horizon"]
            | null
          previous_status:
            | Database["public"]["Enums"]["operations_status"]
            | null
          priority: Database["public"]["Enums"]["operations_priority"]
          reopened_at: string | null
          reopened_by: string | null
          status: Database["public"]["Enums"]["operations_status"]
          title: string
          topics: NonNullable<Json>
          updated_at: string
          can_edit_operations_mission: boolean | null
          can_view_operations_mission: boolean | null
        }
        ComputedFields:
          | "can_edit_operations_mission"
          | "can_view_operations_mission"
        Insert: {
          archived_at?: string | null
          category?: string | null
          collaborator_ids?: string[]
          completed_at?: string | null
          completed_by?: string | null
          completion_note?: string | null
          complexity?: Database["public"]["Enums"]["operations_complexity"]
          created_at?: string
          created_by: string
          description?: string | null
          due_date?: string | null
          due_time?: string | null
          estimated_effort_min?: number | null
          horizon?: Database["public"]["Enums"]["operations_horizon"]
          id?: string
          owner_id?: string | null
          previous_horizon?:
            | Database["public"]["Enums"]["operations_horizon"]
            | null
          previous_status?:
            | Database["public"]["Enums"]["operations_status"]
            | null
          priority?: Database["public"]["Enums"]["operations_priority"]
          reopened_at?: string | null
          reopened_by?: string | null
          status?: Database["public"]["Enums"]["operations_status"]
          title: string
          topics?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          category?: string | null
          collaborator_ids?: string[]
          completed_at?: string | null
          completed_by?: string | null
          completion_note?: string | null
          complexity?: Database["public"]["Enums"]["operations_complexity"]
          created_at?: string
          created_by?: string
          description?: string | null
          due_date?: string | null
          due_time?: string | null
          estimated_effort_min?: number | null
          horizon?: Database["public"]["Enums"]["operations_horizon"]
          id?: string
          owner_id?: string | null
          previous_horizon?:
            | Database["public"]["Enums"]["operations_horizon"]
            | null
          previous_status?:
            | Database["public"]["Enums"]["operations_status"]
            | null
          priority?: Database["public"]["Enums"]["operations_priority"]
          reopened_at?: string | null
          reopened_by?: string | null
          status?: Database["public"]["Enums"]["operations_status"]
          title?: string
          topics?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      personal_tasks: {
        Row: {
          completed_at: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          description: string | null
          due_date: string | null
          due_time: string | null
          id: string
          location: string | null
          priority: string
          reminder_at: string | null
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          due_time?: string | null
          id?: string
          location?: string | null
          priority?: string
          reminder_at?: string | null
          status?: string
          title: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          completed_at?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          due_time?: string | null
          id?: string
          location?: string | null
          priority?: string
          reminder_at?: string | null
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      podcasts: {
        Row: {
          cover_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          drive_links: Json | null
          edit_date: string | null
          edit_time: string | null
          guest: string | null
          id: string
          owner: string | null
          platforms: string[] | null
          publish_date: string | null
          publish_time: string | null
          push_recording_sent_at: string | null
          record_date: string | null
          record_time: string | null
          status: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          drive_links?: Json | null
          edit_date?: string | null
          edit_time?: string | null
          guest?: string | null
          id?: string
          owner?: string | null
          platforms?: string[] | null
          publish_date?: string | null
          publish_time?: string | null
          push_recording_sent_at?: string | null
          record_date?: string | null
          record_time?: string | null
          status?: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          drive_links?: Json | null
          edit_date?: string | null
          edit_time?: string | null
          guest?: string | null
          id?: string
          owner?: string | null
          platforms?: string[] | null
          publish_date?: string | null
          publish_time?: string | null
          push_recording_sent_at?: string | null
          record_date?: string | null
          record_time?: string | null
          status?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      post_history: {
        Row: {
          action: string
          changed_by: string | null
          created_at: string
          diff: Json | null
          id: string
          post_id: string | null
          snapshot: Json | null
        }
        ComputedFields: never
        Insert: {
          action: string
          changed_by?: string | null
          created_at?: string
          diff?: Json | null
          id?: string
          post_id?: string | null
          snapshot?: Json | null
        }
        Update: {
          action?: string
          changed_by?: string | null
          created_at?: string
          diff?: Json | null
          id?: string
          post_id?: string | null
          snapshot?: Json | null
        }
        Relationships: []
      }
      post_media: {
        Row: {
          created_at: string
          id: string
          media_type: string
          media_url: string
          position: number
          post_id: string
          storage_path: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          media_type?: string
          media_url: string
          position?: number
          post_id: string
          storage_path?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          media_type?: string
          media_url?: string
          position?: number
          post_id?: string
          storage_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "post_media_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          birthday_user_ids: string[]
          blocked_reason: string | null
          campaign: string | null
          caption: string | null
          completed: boolean
          completed_at: string | null
          completed_by: string | null
          completed_by_id: string | null
          cover_url: string | null
          created_at: string
          created_by: string | null
          date: string
          drive_links: NonNullable<Json>
          drive_url: string | null
          google_event_id: string | null
          id: string
          is_blocked: boolean
          is_system_generated: boolean
          next_action: string | null
          notes: string | null
          owner: string | null
          platforms: string[]
          podcast_id: string | null
          podcast_stage: string | null
          priority: string
          push_late_sent_at: string | null
          push_upcoming_sent_at: string | null
          reminder_15m_sent_at: string | null
          reminder_1h_sent_at: string | null
          reminder_24h_sent_at: string | null
          script_id: string | null
          status: string
          time: string | null
          title: string
          type: string
          unblock_expected_at: string | null
          updated_at: string
          updated_by: string | null
          xp_completion_awarded_at: string | null
          xp_creation_awarded_at: string | null
          tobias_eligible_reel: boolean | null
          tobias_snapshot: Json | null
        }
        ComputedFields: "tobias_eligible_reel" | "tobias_snapshot"
        Insert: {
          birthday_user_ids?: string[]
          blocked_reason?: string | null
          campaign?: string | null
          caption?: string | null
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          completed_by_id?: string | null
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          date: string
          drive_links?: NonNullable<Json>
          drive_url?: string | null
          google_event_id?: string | null
          id?: string
          is_blocked?: boolean
          is_system_generated?: boolean
          next_action?: string | null
          notes?: string | null
          owner?: string | null
          platforms?: string[]
          podcast_id?: string | null
          podcast_stage?: string | null
          priority?: string
          push_late_sent_at?: string | null
          push_upcoming_sent_at?: string | null
          reminder_15m_sent_at?: string | null
          reminder_1h_sent_at?: string | null
          reminder_24h_sent_at?: string | null
          script_id?: string | null
          status?: string
          time?: string | null
          title: string
          type?: string
          unblock_expected_at?: string | null
          updated_at?: string
          updated_by?: string | null
          xp_completion_awarded_at?: string | null
          xp_creation_awarded_at?: string | null
        }
        Update: {
          birthday_user_ids?: string[]
          blocked_reason?: string | null
          campaign?: string | null
          caption?: string | null
          completed?: boolean
          completed_at?: string | null
          completed_by?: string | null
          completed_by_id?: string | null
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          date?: string
          drive_links?: NonNullable<Json>
          drive_url?: string | null
          google_event_id?: string | null
          id?: string
          is_blocked?: boolean
          is_system_generated?: boolean
          next_action?: string | null
          notes?: string | null
          owner?: string | null
          platforms?: string[]
          podcast_id?: string | null
          podcast_stage?: string | null
          priority?: string
          push_late_sent_at?: string | null
          push_upcoming_sent_at?: string | null
          reminder_15m_sent_at?: string | null
          reminder_1h_sent_at?: string | null
          reminder_24h_sent_at?: string | null
          script_id?: string | null
          status?: string
          time?: string | null
          title?: string
          type?: string
          unblock_expected_at?: string | null
          updated_at?: string
          updated_by?: string | null
          xp_completion_awarded_at?: string | null
          xp_creation_awarded_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "posts_podcast_id_fkey"
            columns: ["podcast_id"]
            isOneToOne: false
            referencedRelation: "podcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_script_id_fkey"
            columns: ["script_id"]
            isOneToOne: false
            referencedRelation: "daily_items"
            referencedColumns: ["id"]
          },
        ]
      }
      posts_status_backup: {
        Row: {
          backed_up_at: string
          id: string
          old_status: string
        }
        ComputedFields: never
        Insert: {
          backed_up_at?: string
          id: string
          old_status: string
        }
        Update: {
          backed_up_at?: string
          id?: string
          old_status?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          approved: boolean
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string
          email: string | null
          google_calendar_email: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name: string
          email?: string | null
          google_calendar_email?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          approved?: boolean
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string
          email?: string | null
          google_calendar_email?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      publish_logs: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          post_id: string
          request_payload: Json | null
          response_payload: Json | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          post_id: string
          request_payload?: Json | null
          response_payload?: Json | null
          status: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          post_id?: string
          request_payload?: Json | null
          response_payload?: Json | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "publish_logs_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "social_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_seen_at: string
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_seen_at?: string
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_seen_at?: string
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      quest_progress_events: {
        Row: {
          created_at: string
          id: string
          instance_key: string
          quest_id: string
          source_event_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          instance_key: string
          quest_id: string
          source_event_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          instance_key?: string
          quest_id?: string
          source_event_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quest_progress_events_quest_id_fkey"
            columns: ["quest_id"]
            isOneToOne: false
            referencedRelation: "quests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quest_progress_events_source_event_id_fkey"
            columns: ["source_event_id"]
            isOneToOne: false
            referencedRelation: "user_xp_events"
            referencedColumns: ["id"]
          },
        ]
      }
      quests: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          ends_at: string | null
          guild_xp_reward: number
          id: string
          personal_xp_reward: number
          quest_type: string
          repeat_rule: string | null
          scope: string
          slug: string | null
          starts_at: string | null
          status: string
          target_type: string
          target_value: number
          title: string
          updated_at: string
          xp_reward: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          guild_xp_reward?: number
          id?: string
          personal_xp_reward?: number
          quest_type?: string
          repeat_rule?: string | null
          scope?: string
          slug?: string | null
          starts_at?: string | null
          status?: string
          target_type?: string
          target_value?: number
          title: string
          updated_at?: string
          xp_reward?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          guild_xp_reward?: number
          id?: string
          personal_xp_reward?: number
          quest_type?: string
          repeat_rule?: string | null
          scope?: string
          slug?: string | null
          starts_at?: string | null
          status?: string
          target_type?: string
          target_value?: number
          title?: string
          updated_at?: string
          xp_reward?: number
        }
        Relationships: []
      }
      rpg_character_sheets: {
        Row: {
          archetype: string | null
          attributes_json: NonNullable<Json>
          avatar_url: string | null
          body_damage_json: NonNullable<Json>
          character_name: string
          class_name: string | null
          combat_abilities_json: NonNullable<Json>
          combat_json: NonNullable<Json>
          conditions_json: NonNullable<Json>
          created_at: string
          defense: number
          description: string | null
          energy: number
          energy_max: number
          equipment_json: NonNullable<Json>
          hp_current: number
          hp_max: number
          hp_temporary: number
          id: string
          initiative: number
          items_json: NonNullable<Json>
          level: number
          luck: number
          melee_combat_json: NonNullable<Json>
          movement: number
          notebooks_json: NonNullable<Json>
          notes_json: NonNullable<Json>
          origin: string | null
          player_name: string | null
          proficiencies_json: NonNullable<Json>
          pronoun: string | null
          ranged_combat_json: NonNullable<Json>
          resistances_json: NonNullable<Json>
          short_description: string | null
          skills_json: NonNullable<Json>
          updated_at: string
          user_id: string
          valuables_json: NonNullable<Json>
          weapons_json: NonNullable<Json>
          xp: number
          xp_to_next_level: number
        }
        ComputedFields: never
        Insert: {
          archetype?: string | null
          attributes_json?: NonNullable<Json>
          avatar_url?: string | null
          body_damage_json?: NonNullable<Json>
          character_name?: string
          class_name?: string | null
          combat_abilities_json?: NonNullable<Json>
          combat_json?: NonNullable<Json>
          conditions_json?: NonNullable<Json>
          created_at?: string
          defense?: number
          description?: string | null
          energy?: number
          energy_max?: number
          equipment_json?: NonNullable<Json>
          hp_current?: number
          hp_max?: number
          hp_temporary?: number
          id?: string
          initiative?: number
          items_json?: NonNullable<Json>
          level?: number
          luck?: number
          melee_combat_json?: NonNullable<Json>
          movement?: number
          notebooks_json?: NonNullable<Json>
          notes_json?: NonNullable<Json>
          origin?: string | null
          player_name?: string | null
          proficiencies_json?: NonNullable<Json>
          pronoun?: string | null
          ranged_combat_json?: NonNullable<Json>
          resistances_json?: NonNullable<Json>
          short_description?: string | null
          skills_json?: NonNullable<Json>
          updated_at?: string
          user_id: string
          valuables_json?: NonNullable<Json>
          weapons_json?: NonNullable<Json>
          xp?: number
          xp_to_next_level?: number
        }
        Update: {
          archetype?: string | null
          attributes_json?: NonNullable<Json>
          avatar_url?: string | null
          body_damage_json?: NonNullable<Json>
          character_name?: string
          class_name?: string | null
          combat_abilities_json?: NonNullable<Json>
          combat_json?: NonNullable<Json>
          conditions_json?: NonNullable<Json>
          created_at?: string
          defense?: number
          description?: string | null
          energy?: number
          energy_max?: number
          equipment_json?: NonNullable<Json>
          hp_current?: number
          hp_max?: number
          hp_temporary?: number
          id?: string
          initiative?: number
          items_json?: NonNullable<Json>
          level?: number
          luck?: number
          melee_combat_json?: NonNullable<Json>
          movement?: number
          notebooks_json?: NonNullable<Json>
          notes_json?: NonNullable<Json>
          origin?: string | null
          player_name?: string | null
          proficiencies_json?: NonNullable<Json>
          pronoun?: string | null
          ranged_combat_json?: NonNullable<Json>
          resistances_json?: NonNullable<Json>
          short_description?: string | null
          skills_json?: NonNullable<Json>
          updated_at?: string
          user_id?: string
          valuables_json?: NonNullable<Json>
          weapons_json?: NonNullable<Json>
          xp?: number
          xp_to_next_level?: number
        }
        Relationships: []
      }
      rpg_dice_rolls: {
        Row: {
          character_sheet_id: string | null
          created_at: string
          dice_results_json: NonNullable<Json>
          formula: string
          id: string
          modifier: number
          note: string | null
          roll_type: string
          total: number
          user_id: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          character_sheet_id?: string | null
          created_at?: string
          dice_results_json?: NonNullable<Json>
          formula: string
          id?: string
          modifier?: number
          note?: string | null
          roll_type?: string
          total?: number
          user_id: string
          visibility?: string
        }
        Update: {
          character_sheet_id?: string | null
          created_at?: string
          dice_results_json?: NonNullable<Json>
          formula?: string
          id?: string
          modifier?: number
          note?: string | null
          roll_type?: string
          total?: number
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "rpg_dice_rolls_character_sheet_id_fkey"
            columns: ["character_sheet_id"]
            isOneToOne: false
            referencedRelation: "rpg_character_sheets"
            referencedColumns: ["id"]
          },
        ]
      }
      rpg_mission_silences: {
        Row: {
          created_at: string
          mission_id: string
          until: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          mission_id: string
          until: string
          user_id: string
        }
        Update: {
          created_at?: string
          mission_id?: string
          until?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rpg_mission_silences_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "rpg_missions"
            referencedColumns: ["id"]
          },
        ]
      }
      rpg_missions: {
        Row: {
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string
          description: string | null
          due_date: string | null
          id: string
          priority: string
          status: string
          title: string
          topics: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          status?: string
          title: string
          topics?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          status?: string
          title?: string
          topics?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      scripts: {
        Row: {
          content: string
          content_html: string | null
          created_at: string
          created_by: string | null
          doc_id: string | null
          drive_url: string | null
          id: string
          import_error: string | null
          import_status: string
          imported_at: string | null
          tags: string[]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          content_html?: string | null
          created_at?: string
          created_by?: string | null
          doc_id?: string | null
          drive_url?: string | null
          id?: string
          import_error?: string | null
          import_status?: string
          imported_at?: string | null
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          content_html?: string | null
          created_at?: string
          created_by?: string | null
          doc_id?: string | null
          drive_url?: string | null
          id?: string
          import_error?: string | null
          import_status?: string
          imported_at?: string | null
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      social_accounts: {
        Row: {
          account_name: string | null
          connected_at: string | null
          created_at: string
          id: string
          instagram_user_id: string | null
          platform: string
          token_expires_at: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          account_name?: string | null
          connected_at?: string | null
          created_at?: string
          id?: string
          instagram_user_id?: string | null
          platform?: string
          token_expires_at?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          account_name?: string | null
          connected_at?: string | null
          created_at?: string
          id?: string
          instagram_user_id?: string | null
          platform?: string
          token_expires_at?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      social_posts: {
        Row: {
          caption: string | null
          created_at: string
          created_by: string | null
          error_message: string | null
          id: string
          instagram_media_id: string | null
          post_type: string
          published_at: string | null
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          id?: string
          instagram_media_id?: string | null
          post_type?: string
          published_at?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          id?: string
          instagram_media_id?: string | null
          post_type?: string
          published_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      team_checklists: {
        Row: {
          category_id: string
          created_at: string
          created_by: string
          description: string | null
          id: string
          is_archived: boolean
          name: string
          position: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          is_archived?: boolean
          name: string
          position?: number
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          is_archived?: boolean
          name?: string
          position?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_checklists_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "checklist_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_checklists_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tobias_connection: {
        Row: {
          connected_at: string | null
          enabled: boolean
          key_hash: string | null
          last_seen_at: string | null
          singleton: boolean
        }
        ComputedFields: never
        Insert: {
          connected_at?: string | null
          enabled?: boolean
          key_hash?: string | null
          last_seen_at?: string | null
          singleton?: boolean
        }
        Update: {
          connected_at?: string | null
          enabled?: boolean
          key_hash?: string | null
          last_seen_at?: string | null
          singleton?: boolean
        }
        Relationships: []
      }
      tobias_publish_authorizers: {
        Row: {
          granted_at: string
          granted_by: string
          revoked_at: string | null
          revoked_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          granted_by: string
          revoked_at?: string | null
          revoked_by?: string | null
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string
          revoked_at?: string | null
          revoked_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tobias_publish_authorizers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tobias_reel_audit: {
        Row: {
          actor: string
          created_at: string
          id: number
          queue_id: string
          revision: string
          state: string
        }
        ComputedFields: never
        Insert: {
          actor: string
          created_at?: string
          id?: never
          queue_id: string
          revision: string
          state: string
        }
        Update: {
          actor?: string
          created_at?: string
          id?: never
          queue_id?: string
          revision?: string
          state?: string
        }
        Relationships: []
      }
      tobias_reel_queue: {
        Row: {
          approved_at: string
          approved_by: string
          caption: string
          claimed_at: string | null
          cover_path: string
          cover_sha256: string
          error_code: string | null
          finished_at: string | null
          id: string
          media_id: string | null
          permalink: string | null
          post_id: string
          post_version: string
          revision: string
          scheduled_at: string
          snapshot: NonNullable<Json>
          state: string
          target: string
          video_path: string
          video_sha256: string
        }
        ComputedFields: never
        Insert: {
          approved_at?: string
          approved_by: string
          caption: string
          claimed_at?: string | null
          cover_path: string
          cover_sha256: string
          error_code?: string | null
          finished_at?: string | null
          id?: string
          media_id?: string | null
          permalink?: string | null
          post_id: string
          post_version: string
          revision?: string
          scheduled_at: string
          snapshot: NonNullable<Json>
          state?: string
          target?: string
          video_path: string
          video_sha256: string
        }
        Update: {
          approved_at?: string
          approved_by?: string
          caption?: string
          claimed_at?: string | null
          cover_path?: string
          cover_sha256?: string
          error_code?: string | null
          finished_at?: string | null
          id?: string
          media_id?: string | null
          permalink?: string | null
          post_id?: string
          post_version?: string
          revision?: string
          scheduled_at?: string
          snapshot?: NonNullable<Json>
          state?: string
          target?: string
          video_path?: string
          video_sha256?: string
        }
        Relationships: []
      }
      user_quest_progress: {
        Row: {
          claimed_at: string | null
          completed_at: string | null
          created_at: string
          current_value: number
          id: string
          instance_key: string
          quest_id: string
          started_at: string
          status: string
          target_value: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          completed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          instance_key?: string
          quest_id: string
          started_at?: string
          status?: string
          target_value?: number
          updated_at?: string
          user_id?: string
        }
        Update: {
          claimed_at?: string | null
          completed_at?: string | null
          created_at?: string
          current_value?: number
          id?: string
          instance_key?: string
          quest_id?: string
          started_at?: string
          status?: string
          target_value?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_quest_progress_quest_id_fkey"
            columns: ["quest_id"]
            isOneToOne: false
            referencedRelation: "quests"
            referencedColumns: ["id"]
          },
        ]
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
      user_xp: {
        Row: {
          created_at: string
          current_streak: number
          guild_tasks_completed_count: number
          last_daily_reward_date: string | null
          level: number
          longest_streak: number
          posts_completed_count: number
          posts_created_count: number
          quests_completed_count: number
          total_xp: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_streak?: number
          guild_tasks_completed_count?: number
          last_daily_reward_date?: string | null
          level?: number
          longest_streak?: number
          posts_completed_count?: number
          posts_created_count?: number
          quests_completed_count?: number
          total_xp?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_streak?: number
          guild_tasks_completed_count?: number
          last_daily_reward_date?: string | null
          level?: number
          longest_streak?: number
          posts_completed_count?: number
          posts_created_count?: number
          quests_completed_count?: number
          total_xp?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_xp_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_xp_events: {
        Row: {
          created_at: string
          event_date: string | null
          event_type: string
          guild_xp: number
          id: string
          idempotency_key: string
          metadata: NonNullable<Json>
          recipient_user_id: string | null
          reference_id: string | null
          reference_type: string | null
          user_id: string
          xp_amount: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_date?: string | null
          event_type: string
          guild_xp?: number
          id?: string
          idempotency_key: string
          metadata?: NonNullable<Json>
          recipient_user_id?: string | null
          reference_id?: string | null
          reference_type?: string | null
          user_id: string
          xp_amount: number
        }
        Update: {
          created_at?: string
          event_date?: string | null
          event_type?: string
          guild_xp?: number
          id?: string
          idempotency_key?: string
          metadata?: NonNullable<Json>
          recipient_user_id?: string | null
          reference_id?: string | null
          reference_type?: string | null
          user_id?: string
          xp_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_xp_events_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      z_news_items: {
        Row: {
          caption_suggestion: string | null
          category: string | null
          created_at: string
          created_by: string | null
          editorial_status: string
          hook_suggestion: string | null
          id: string
          image_url: string | null
          original_url: string | null
          published_at: string | null
          relevance: string
          source_name: string | null
          source_url: string | null
          suggested_format: string | null
          summary: string | null
          title: string
          updated_at: string
          zforce_angle: string | null
        }
        ComputedFields: never
        Insert: {
          caption_suggestion?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          editorial_status?: string
          hook_suggestion?: string | null
          id?: string
          image_url?: string | null
          original_url?: string | null
          published_at?: string | null
          relevance?: string
          source_name?: string | null
          source_url?: string | null
          suggested_format?: string | null
          summary?: string | null
          title: string
          updated_at?: string
          zforce_angle?: string | null
        }
        Update: {
          caption_suggestion?: string | null
          category?: string | null
          created_at?: string
          created_by?: string | null
          editorial_status?: string
          hook_suggestion?: string | null
          id?: string
          image_url?: string | null
          original_url?: string | null
          published_at?: string | null
          relevance?: string
          source_name?: string | null
          source_url?: string | null
          suggested_format?: string | null
          summary?: string | null
          title?: string
          updated_at?: string
          zforce_angle?: string | null
        }
        Relationships: []
      }
      z_news_settings: {
        Row: {
          categories: string[]
          created_at: string
          daily_update_time: string
          id: string
          keywords: string[]
          max_items_per_day: number
          sources: string[]
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          categories?: string[]
          created_at?: string
          daily_update_time?: string
          id?: string
          keywords?: string[]
          max_items_per_day?: number
          sources?: string[]
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          categories?: string[]
          created_at?: string
          daily_update_time?: string
          id?: string
          keywords?: string[]
          max_items_per_day?: number
          sources?: string[]
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_adjust_user_xp: {
        Args: { _delta: number; _reason?: string; _user_id: string }
        Returns: Json
      }
      admin_get_user_contact: {
        Args: { _user_id: string }
        Returns: {
          google_calendar_email: string
          phone: string
        }[]
      }
      admin_list_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          approved: boolean
          avatar_url: string
          bio: string
          created_at: string
          display_name: string
          email: string
          google_calendar_email: string
          id: string
          phone: string
        }[]
      }
      award_gamification_event: {
        Args: {
          _actor_user_id: string
          _event_type: string
          _guild_xp: number
          _idempotency_key: string
          _metadata: Json
          _personal_xp: number
          _recipient_user_id: string
          _reference_id: string
          _reference_type: string
        }
        Returns: Json
      }
      award_post_creation_xp: { Args: { _post_id: string }; Returns: Json }
      calc_guild_level: { Args: { _xp: number }; Returns: number }
      calc_user_level: { Args: { _xp: number }; Returns: number }
      calc_xp_level: { Args: { _xp: number }; Returns: number }
      can_edit_operations_mission: {
        Args: {
          _mission: Omit<
            Database["public"]["Tables"]["operations_missions"]["Row"],
            Database["public"]["Tables"]["operations_missions"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      can_view_operations_mission: {
        Args: {
          _mission: Omit<
            Database["public"]["Tables"]["operations_missions"]["Row"],
            Database["public"]["Tables"]["operations_missions"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      claim_daily_xp: { Args: Record<PropertyKey, never>; Returns: Json }
      claim_quest_reward: { Args: { _quest_id: string }; Returns: Json }
      complete_daily_item: {
        Args: { _item_id: string; _note?: string }
        Returns: {
          blocked_reason: string | null
          completed: boolean
          completed_at: string | null
          completed_by: string | null
          completion_note: string | null
          created_at: string
          data: NonNullable<Json>
          date: string
          id: string
          is_blocked: boolean
          kind: string
          next_action: string | null
          notes: string | null
          owner_id: string | null
          priority: string
          progress: number
          push_pending_sent_at: string | null
          responsible: string | null
          title: string
          unblock_expected_at: string | null
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "daily_items"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      complete_operations_mission: {
        Args: { _mission_id: string; _note?: string }
        Returns: {
          archived_at: string | null
          category: string | null
          collaborator_ids: string[]
          completed_at: string | null
          completed_by: string | null
          completion_note: string | null
          complexity: Database["public"]["Enums"]["operations_complexity"]
          created_at: string
          created_by: string
          description: string | null
          due_date: string | null
          due_time: string | null
          estimated_effort_min: number | null
          horizon: Database["public"]["Enums"]["operations_horizon"]
          id: string
          owner_id: string | null
          previous_horizon:
            | Database["public"]["Enums"]["operations_horizon"]
            | null
          previous_status:
            | Database["public"]["Enums"]["operations_status"]
            | null
          priority: Database["public"]["Enums"]["operations_priority"]
          reopened_at: string | null
          reopened_by: string | null
          status: Database["public"]["Enums"]["operations_status"]
          title: string
          topics: NonNullable<Json>
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "operations_missions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      complete_post: { Args: { _post_id: string }; Returns: Json }
      confirm_overdue_checkin: {
        Args: { p_id: string; p_note?: string; p_source: string }
        Returns: Json
      }
      convert_idea_to_post: {
        Args: { _idea_id: string; _post_payload: Json }
        Returns: Json
      }
      generate_checklist_occurrences: {
        Args: { _through?: string }
        Returns: number
      }
      get_my_contact: {
        Args: Record<PropertyKey, never>
        Returns: {
          google_calendar_email: string
          phone: string
        }[]
      }
      get_or_create_direct_conversation: {
        Args: { _other_user_id: string }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_approved: { Args: { _user_id: string }; Returns: boolean }
      is_conversation_participant: {
        Args: { _conversation_id: string; _user_id: string }
        Returns: boolean
      }
      log_operational_activity: {
        Args: {
          _checklist_item_id: string
          _daily_item_id: string
          _event_type: string
          _metadata: Json
          _post_id: string
        }
        Returns: undefined
      }
      move_idea_on_board: {
        Args: { _idea_id: string; _position: number; _stage: string }
        Returns: {
          approach: string | null
          archived_at: string | null
          assigned_to: string | null
          audience: string | null
          board_position: number
          board_stage: string
          body: string | null
          content_line_id: string | null
          converted_at: string | null
          converted_post_id: string | null
          created_at: string
          created_by: string
          discarded_at: string | null
          hook: string | null
          id: string
          is_pinned: boolean
          priority: string
          reference_notes: string | null
          source_url: string | null
          status: string
          subcategory_id: string | null
          suggested_date: string | null
          suggested_format: string | null
          suggested_platforms: string[] | null
          tags: string[]
          title: string
          updated_at: string
          visibility: string
        }
        SetofOptions: {
          from: "*"
          to: "content_ideas"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      move_operations_mission: {
        Args: {
          _mission_id: string
          _new_horizon: Database["public"]["Enums"]["operations_horizon"]
        }
        Returns: {
          archived_at: string | null
          category: string | null
          collaborator_ids: string[]
          completed_at: string | null
          completed_by: string | null
          completion_note: string | null
          complexity: Database["public"]["Enums"]["operations_complexity"]
          created_at: string
          created_by: string
          description: string | null
          due_date: string | null
          due_time: string | null
          estimated_effort_min: number | null
          horizon: Database["public"]["Enums"]["operations_horizon"]
          id: string
          owner_id: string | null
          previous_horizon:
            | Database["public"]["Enums"]["operations_horizon"]
            | null
          previous_status:
            | Database["public"]["Enums"]["operations_status"]
            | null
          priority: Database["public"]["Enums"]["operations_priority"]
          reopened_at: string | null
          reopened_by: string | null
          status: Database["public"]["Enums"]["operations_status"]
          title: string
          topics: NonNullable<Json>
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "operations_missions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      process_quest_progress_for_event: {
        Args: { _event_id: string }
        Returns: undefined
      }
      push_dispatch: { Args: { payload: Json }; Returns: undefined }
      quest_instance_key: {
        Args: { _at?: string; _quest_type: string }
        Returns: string
      }
      reopen_operations_mission: {
        Args: {
          _mission_id: string
          _new_status?: Database["public"]["Enums"]["operations_status"]
        }
        Returns: {
          archived_at: string | null
          category: string | null
          collaborator_ids: string[]
          completed_at: string | null
          completed_by: string | null
          completion_note: string | null
          complexity: Database["public"]["Enums"]["operations_complexity"]
          created_at: string
          created_by: string
          description: string | null
          due_date: string | null
          due_time: string | null
          estimated_effort_min: number | null
          horizon: Database["public"]["Enums"]["operations_horizon"]
          id: string
          owner_id: string | null
          previous_horizon:
            | Database["public"]["Enums"]["operations_horizon"]
            | null
          previous_status:
            | Database["public"]["Enums"]["operations_status"]
            | null
          priority: Database["public"]["Enums"]["operations_priority"]
          reopened_at: string | null
          reopened_by: string | null
          status: Database["public"]["Enums"]["operations_status"]
          title: string
          topics: NonNullable<Json>
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "operations_missions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_checklist_task_status: {
        Args: {
          _block_reason?: Database["public"]["Enums"]["checklist_block_reason"]
          _block_reason_other?: string
          _help_requested_from?: string
          _needs_help?: boolean
          _note?: string
          _status: Database["public"]["Enums"]["checklist_status"]
          _task_id: string
        }
        Returns: {
          block_reason:
            | Database["public"]["Enums"]["checklist_block_reason"]
            | null
          block_reason_other: string | null
          checklist_id: string
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string
          delegated_reason: string | null
          description: string | null
          due_at: string | null
          help_requested_from: string | null
          id: string
          is_archived: boolean
          is_recurrence_template: boolean
          needs_help: boolean
          note: string | null
          position: number
          priority: Database["public"]["Enums"]["checklist_priority"]
          recurrence: Database["public"]["Enums"]["checklist_recurrence"]
          recurrence_config: NonNullable<Json>
          recurrence_template_id: string | null
          responsible_id: string
          scheduled_date: string
          scheduled_time: string | null
          status: Database["public"]["Enums"]["checklist_status"]
          time_slots: string[]
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "checklist_tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_my_guild_task_status: {
        Args: { _new_status: string; _task_id: string }
        Returns: {
          assigned_to: string
          cancelled_at: string | null
          completed_at: string | null
          created_at: string
          created_by: string
          description: string | null
          due_date: string | null
          id: string
          priority: string
          started_at: string | null
          status: string
          title: string
          updated_at: string
          xp_reward: number
        }
        SetofOptions: {
          from: "*"
          to: "guild_tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      tobias_approve_reel: {
        Args: {
          _caption: string
          _cover_path: string
          _cover_sha256: string
          _post_id: string
          _post_version: string
          _scheduled_at: string
          _video_path: string
          _video_sha256: string
        }
        Returns: {
          approved_at: string
          approved_by: string
          caption: string
          claimed_at: string | null
          cover_path: string
          cover_sha256: string
          error_code: string | null
          finished_at: string | null
          id: string
          media_id: string | null
          permalink: string | null
          post_id: string
          post_version: string
          revision: string
          scheduled_at: string
          snapshot: NonNullable<Json>
          state: string
          target: string
          video_path: string
          video_sha256: string
        }
        SetofOptions: {
          from: "*"
          to: "tobias_reel_queue"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      tobias_assert_approver: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      tobias_assert_publisher: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      tobias_can_authorize: { Args: { _user_id: string }; Returns: boolean }
      tobias_can_publish: { Args: Record<PropertyKey, never>; Returns: boolean }
      tobias_cancel_reel: {
        Args: { _post_id: string; _revision: string }
        Returns: {
          approved_at: string
          approved_by: string
          caption: string
          claimed_at: string | null
          cover_path: string
          cover_sha256: string
          error_code: string | null
          finished_at: string | null
          id: string
          media_id: string | null
          permalink: string | null
          post_id: string
          post_version: string
          revision: string
          scheduled_at: string
          snapshot: NonNullable<Json>
          state: string
          target: string
          video_path: string
          video_sha256: string
        }
        SetofOptions: {
          from: "*"
          to: "tobias_reel_queue"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      tobias_claim_reel: {
        Args: { _id: string; _key_hash: string; _revision: string }
        Returns: {
          approved_at: string
          approved_by: string
          caption: string
          claimed_at: string | null
          cover_path: string
          cover_sha256: string
          error_code: string | null
          finished_at: string | null
          id: string
          media_id: string | null
          permalink: string | null
          post_id: string
          post_version: string
          revision: string
          scheduled_at: string
          snapshot: NonNullable<Json>
          state: string
          target: string
          video_path: string
          video_sha256: string
        }
        SetofOptions: {
          from: "*"
          to: "tobias_reel_queue"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      tobias_connection_configure: {
        Args: { _action: string; _hash?: string }
        Returns: Json
      }
      tobias_connection_status: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      tobias_eligible_reel: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["posts"]["Row"],
            Database["public"]["Tables"]["posts"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      tobias_is_social_media: { Args: { _user_id: string }; Returns: boolean }
      tobias_list_due_reels: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          post_id: string
          revision: string
          scheduled_at: string
          target: string
        }[]
      }
      tobias_publish_access: { Args: Record<PropertyKey, never>; Returns: Json }
      tobias_publish_candidates: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          granted: boolean
          user_id: string
        }[]
      }
      tobias_report_reel: {
        Args: {
          _cover_sha256: string
          _error_code: string
          _id: string
          _media_id: string
          _permalink: string
          _revision: string
          _video_sha256: string
        }
        Returns: {
          approved_at: string
          approved_by: string
          caption: string
          claimed_at: string | null
          cover_path: string
          cover_sha256: string
          error_code: string | null
          finished_at: string | null
          id: string
          media_id: string | null
          permalink: string | null
          post_id: string
          post_version: string
          revision: string
          scheduled_at: string
          snapshot: NonNullable<Json>
          state: string
          target: string
          video_path: string
          video_sha256: string
        }
        SetofOptions: {
          from: "*"
          to: "tobias_reel_queue"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      tobias_resolve_reel: {
        Args: {
          _id: string
          _media_id?: string
          _permalink?: string
          _published: boolean
          _revision: string
        }
        Returns: {
          approved_at: string
          approved_by: string
          caption: string
          claimed_at: string | null
          cover_path: string
          cover_sha256: string
          error_code: string | null
          finished_at: string | null
          id: string
          media_id: string | null
          permalink: string | null
          post_id: string
          post_version: string
          revision: string
          scheduled_at: string
          snapshot: NonNullable<Json>
          state: string
          target: string
          video_path: string
          video_sha256: string
        }
        SetofOptions: {
          from: "*"
          to: "tobias_reel_queue"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      tobias_schedule_reel: {
        Args: {
          _caption: string
          _cover_path: string
          _cover_sha256: string
          _not_published_elsewhere: boolean
          _post_id: string
          _post_version: string
          _scheduled_at: string
          _video_path: string
          _video_sha256: string
        }
        Returns: {
          approved_at: string
          approved_by: string
          caption: string
          claimed_at: string | null
          cover_path: string
          cover_sha256: string
          error_code: string | null
          finished_at: string | null
          id: string
          media_id: string | null
          permalink: string | null
          post_id: string
          post_version: string
          revision: string
          scheduled_at: string
          snapshot: NonNullable<Json>
          state: string
          target: string
          video_path: string
          video_sha256: string
        }
        SetofOptions: {
          from: "*"
          to: "tobias_reel_queue"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      tobias_set_publish_permission: {
        Args: { _allowed: boolean; _user_id: string }
        Returns: undefined
      }
      tobias_snapshot: {
        Args: {
          p: Omit<
            Database["public"]["Tables"]["posts"]["Row"],
            Database["public"]["Tables"]["posts"]["ComputedFields"]
          >
        }
        Returns: Json
      }
      toggle_member_responsibility: {
        Args: { _checked: boolean; _id: string }
        Returns: undefined
      }
      transfer_checklist_task: {
        Args: {
          _new_responsible: string
          _note?: string
          _reason: string
          _task_id: string
        }
        Returns: {
          block_reason:
            | Database["public"]["Enums"]["checklist_block_reason"]
            | null
          block_reason_other: string | null
          checklist_id: string
          completed_at: string | null
          completed_by: string | null
          created_at: string
          created_by: string
          delegated_reason: string | null
          description: string | null
          due_at: string | null
          help_requested_from: string | null
          id: string
          is_archived: boolean
          is_recurrence_template: boolean
          needs_help: boolean
          note: string | null
          position: number
          priority: Database["public"]["Enums"]["checklist_priority"]
          recurrence: Database["public"]["Enums"]["checklist_recurrence"]
          recurrence_config: NonNullable<Json>
          recurrence_template_id: string | null
          responsible_id: string
          scheduled_date: string
          scheduled_time: string | null
          status: Database["public"]["Enums"]["checklist_status"]
          time_slots: string[]
          title: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "checklist_tasks"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      uncomplete_daily_item: {
        Args: { _item_id: string }
        Returns: {
          blocked_reason: string | null
          completed: boolean
          completed_at: string | null
          completed_by: string | null
          completion_note: string | null
          created_at: string
          data: NonNullable<Json>
          date: string
          id: string
          is_blocked: boolean
          kind: string
          next_action: string | null
          notes: string | null
          owner_id: string | null
          priority: string
          progress: number
          push_pending_sent_at: string | null
          responsible: string | null
          title: string
          unblock_expected_at: string | null
          updated_at: string
          updated_by: string | null
        }
        SetofOptions: {
          from: "*"
          to: "daily_items"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      zforce_grant_xp: {
        Args: { _amount: number; _reason: string; _user_id: string }
        Returns: undefined
      }
      zforce_recalc_level: { Args: { _xp: number }; Returns: number }
    }
    Enums: {
      app_role: "admin" | "member" | "guild_master" | "master"
      checklist_block_reason:
        | "creative_block"
        | "overload"
        | "missing_information"
        | "dependency"
        | "technical_issue"
        | "unavailability"
        | "other"
      checklist_priority: "low" | "normal" | "high" | "urgent"
      checklist_recurrence:
        | "none"
        | "daily"
        | "weekdays"
        | "weekly"
        | "monthly"
        | "custom"
      checklist_status:
        | "not_started"
        | "in_progress"
        | "waiting_response"
        | "delegated"
        | "blocked"
        | "completed"
      contact_category:
        | "loja"
        | "cosplayer"
        | "fornecedor"
        | "midia"
        | "evento"
        | "influenciador"
        | "outro"
        | "personalidade"
      event_category:
        | "feira"
        | "workshop"
        | "palestra"
        | "live"
        | "gravacao"
        | "reuniao"
        | "festa"
        | "esporte"
        | "cultural"
        | "outro"
      event_format: "presencial" | "online" | "hibrido"
      event_status:
        | "planejado"
        | "confirmado"
        | "em_andamento"
        | "concluido"
        | "cancelado"
      operations_complexity: "small" | "medium" | "large" | "strategic"
      operations_horizon: "short" | "medium" | "long"
      operations_priority: "low" | "normal" | "high" | "urgent"
      operations_status:
        | "todo"
        | "in_progress"
        | "waiting"
        | "blocked"
        | "done"
        | "canceled"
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
      app_role: ["admin", "member", "guild_master", "master"],
      checklist_block_reason: [
        "creative_block",
        "overload",
        "missing_information",
        "dependency",
        "technical_issue",
        "unavailability",
        "other",
      ],
      checklist_priority: ["low", "normal", "high", "urgent"],
      checklist_recurrence: [
        "none",
        "daily",
        "weekdays",
        "weekly",
        "monthly",
        "custom",
      ],
      checklist_status: [
        "not_started",
        "in_progress",
        "waiting_response",
        "delegated",
        "blocked",
        "completed",
      ],
      contact_category: [
        "loja",
        "cosplayer",
        "fornecedor",
        "midia",
        "evento",
        "influenciador",
        "outro",
        "personalidade",
      ],
      event_category: [
        "feira",
        "workshop",
        "palestra",
        "live",
        "gravacao",
        "reuniao",
        "festa",
        "esporte",
        "cultural",
        "outro",
      ],
      event_format: ["presencial", "online", "hibrido"],
      event_status: [
        "planejado",
        "confirmado",
        "em_andamento",
        "concluido",
        "cancelado",
      ],
      operations_complexity: ["small", "medium", "large", "strategic"],
      operations_horizon: ["short", "medium", "long"],
      operations_priority: ["low", "normal", "high", "urgent"],
      operations_status: [
        "todo",
        "in_progress",
        "waiting",
        "blocked",
        "done",
        "canceled",
      ],
    },
  },
} as const
