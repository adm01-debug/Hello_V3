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
    PostgrestVersion: "14.15"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      account_journey_history: {
        Row: {
          account_id: string
          created_at: string
          from_stage: string | null
          id: string
          metadata: Json | null
          reason: string | null
          to_stage: string
          triggered_by: string | null
        }
        Insert: {
          account_id: string
          created_at?: string
          from_stage?: string | null
          id?: string
          metadata?: Json | null
          reason?: string | null
          to_stage: string
          triggered_by?: string | null
        }
        Update: {
          account_id?: string
          created_at?: string
          from_stage?: string | null
          id?: string
          metadata?: Json | null
          reason?: string | null
          to_stage?: string
          triggered_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "account_journey_history_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      account_lockouts: {
        Row: {
          created_at: string
          email: string
          failed_attempts: number
          id: string
          last_failed_at: string | null
          locked_until: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          failed_attempts?: number
          id?: string
          last_failed_at?: string | null
          locked_until?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          failed_attempts?: number
          id?: string
          last_failed_at?: string | null
          locked_until?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      accounts: {
        Row: {
          arr: number | null
          churn_risk_score: number | null
          contract_end_date: string | null
          contract_start_date: string | null
          created_at: string
          csm_agent_name: string | null
          current_stage: string | null
          domain: string | null
          health_factors: Json | null
          health_score: number | null
          id: string
          last_contact_at: string | null
          metadata: Json | null
          mrr: number | null
          name: string
          next_review_at: string | null
          notes: string | null
          segment: string
          status: string
          tags: string[] | null
          updated_at: string
          version: number
        }
        Insert: {
          arr?: number | null
          churn_risk_score?: number | null
          contract_end_date?: string | null
          contract_start_date?: string | null
          created_at?: string
          csm_agent_name?: string | null
          current_stage?: string | null
          domain?: string | null
          health_factors?: Json | null
          health_score?: number | null
          id?: string
          last_contact_at?: string | null
          metadata?: Json | null
          mrr?: number | null
          name: string
          next_review_at?: string | null
          notes?: string | null
          segment?: string
          status?: string
          tags?: string[] | null
          updated_at?: string
          version?: number
        }
        Update: {
          arr?: number | null
          churn_risk_score?: number | null
          contract_end_date?: string | null
          contract_start_date?: string | null
          created_at?: string
          csm_agent_name?: string | null
          current_stage?: string | null
          domain?: string | null
          health_factors?: Json | null
          health_score?: number | null
          id?: string
          last_contact_at?: string | null
          metadata?: Json | null
          mrr?: number | null
          name?: string
          next_review_at?: string | null
          notes?: string | null
          segment?: string
          status?: string
          tags?: string[] | null
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      active_sessions: {
        Row: {
          created_at: string | null
          device_info: Json | null
          expires_at: string | null
          id: string
          ip_address: string | null
          is_active: boolean | null
          last_activity_at: string | null
          location: Json | null
          session_token: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          device_info?: Json | null
          expires_at?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_activity_at?: string | null
          location?: Json | null
          session_token: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          device_info?: Json | null
          expires_at?: string | null
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_activity_at?: string | null
          location?: Json | null
          session_token?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      agent_badges: {
        Row: {
          agent_id: string
          badge_id: string
          earned_at: string
          id: string
        }
        Insert: {
          agent_id: string
          badge_id: string
          earned_at?: string
          id?: string
        }
        Update: {
          agent_id?: string
          badge_id?: string
          earned_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_badges_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_devices: {
        Row: {
          agent_name: string
          created_at: string
          device_name: string
          device_type: string
          extension: string | null
          id: string
          is_enabled: boolean
          ring_delay_seconds: number
          ring_order: number
          sip_uri: string | null
          updated_at: string
        }
        Insert: {
          agent_name: string
          created_at?: string
          device_name: string
          device_type?: string
          extension?: string | null
          id?: string
          is_enabled?: boolean
          ring_delay_seconds?: number
          ring_order?: number
          sip_uri?: string | null
          updated_at?: string
        }
        Update: {
          agent_name?: string
          created_at?: string
          device_name?: string
          device_type?: string
          extension?: string | null
          id?: string
          is_enabled?: boolean
          ring_delay_seconds?: number
          ring_order?: number
          sip_uri?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      agent_goals: {
        Row: {
          agent_name: string
          calls_target: number
          created_at: string
          id: string
          performance_target: number
          satisfaction_target: number
          updated_at: string
        }
        Insert: {
          agent_name: string
          calls_target?: number
          created_at?: string
          id?: string
          performance_target?: number
          satisfaction_target?: number
          updated_at?: string
        }
        Update: {
          agent_name?: string
          calls_target?: number
          created_at?: string
          id?: string
          performance_target?: number
          satisfaction_target?: number
          updated_at?: string
        }
        Relationships: []
      }
      agent_ring_settings: {
        Row: {
          agent_name: string
          created_at: string
          dnd_enabled: boolean
          dnd_schedule: Json | null
          fallback_action: string
          id: string
          ring_strategy: string
          ring_timeout_seconds: number
          updated_at: string
        }
        Insert: {
          agent_name: string
          created_at?: string
          dnd_enabled?: boolean
          dnd_schedule?: Json | null
          fallback_action?: string
          id?: string
          ring_strategy?: string
          ring_timeout_seconds?: number
          updated_at?: string
        }
        Update: {
          agent_name?: string
          created_at?: string
          dnd_enabled?: boolean
          dnd_schedule?: Json | null
          fallback_action?: string
          id?: string
          ring_strategy?: string
          ring_timeout_seconds?: number
          updated_at?: string
        }
        Relationships: []
      }
      agent_shifts: {
        Row: {
          agent_name: string
          break_minutes: number
          created_at: string
          created_by: string | null
          end_time: string
          id: string
          notes: string | null
          shift_date: string
          start_time: string
          status: string
          template_id: string | null
          updated_at: string
        }
        Insert: {
          agent_name: string
          break_minutes?: number
          created_at?: string
          created_by?: string | null
          end_time: string
          id?: string
          notes?: string | null
          shift_date: string
          start_time: string
          status?: string
          template_id?: string | null
          updated_at?: string
        }
        Update: {
          agent_name?: string
          break_minutes?: number
          created_at?: string
          created_by?: string | null
          end_time?: string
          id?: string
          notes?: string | null
          shift_date?: string
          start_time?: string
          status?: string
          template_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_shifts_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "shift_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_skills: {
        Row: {
          agent_name: string
          certified_at: string | null
          certified_by: string | null
          created_at: string
          id: string
          proficiency: number
          skill_id: string
          updated_at: string
        }
        Insert: {
          agent_name: string
          certified_at?: string | null
          certified_by?: string | null
          created_at?: string
          id?: string
          proficiency?: number
          skill_id: string
          updated_at?: string
        }
        Update: {
          agent_name?: string
          certified_at?: string | null
          certified_by?: string | null
          created_at?: string
          id?: string
          proficiency?: number
          skill_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_skills_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_trunk_assignments: {
        Row: {
          agent_id: string
          created_at: string
          created_by: string | null
          id: string
          is_primary: boolean
          trunk_id: string
          updated_at: string
          version: number
        }
        Insert: {
          agent_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_primary?: boolean
          trunk_id: string
          updated_at?: string
          version?: number
        }
        Update: {
          agent_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_primary?: boolean
          trunk_id?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "agent_trunk_assignments_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_trunk_assignments_trunk_id_fkey"
            columns: ["trunk_id"]
            isOneToOne: false
            referencedRelation: "voip_trunks"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_weekly_stats: {
        Row: {
          agent_id: string
          avg_performance: number | null
          avg_satisfaction: number | null
          badges_earned: number
          created_at: string
          id: string
          points_earned: number
          total_calls: number
          total_duration_seconds: number
          updated_at: string
          week_start: string
        }
        Insert: {
          agent_id: string
          avg_performance?: number | null
          avg_satisfaction?: number | null
          badges_earned?: number
          created_at?: string
          id?: string
          points_earned?: number
          total_calls?: number
          total_duration_seconds?: number
          updated_at?: string
          week_start: string
        }
        Update: {
          agent_id?: string
          avg_performance?: number | null
          avg_satisfaction?: number | null
          badges_earned?: number
          created_at?: string
          id?: string
          points_earned?: number
          total_calls?: number
          total_duration_seconds?: number
          updated_at?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_weekly_stats_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      rh_colaboradores_espelho: {
        Row: {
          cargo: string
          cargo_cbo: string | null
          cargo_nivel: string | null
          data_admissao: string | null
          data_desligamento: string | null
          departamento: string | null
          email: string | null
          matricula: string | null
          nome: string
          nome_social: string | null
          origem_atualizado_em: string | null
          origem_id: string
          sincronizacao_erro: string | null
          sincronizado_em: string
          status: string
          supervisor_origem_id: string | null
        }
        Insert: {
          cargo: string
          cargo_cbo?: string | null
          cargo_nivel?: string | null
          data_admissao?: string | null
          data_desligamento?: string | null
          departamento?: string | null
          email?: string | null
          matricula?: string | null
          nome: string
          nome_social?: string | null
          origem_atualizado_em?: string | null
          origem_id: string
          sincronizacao_erro?: string | null
          sincronizado_em?: string
          status: string
          supervisor_origem_id?: string | null
        }
        Update: {
          cargo?: string
          cargo_cbo?: string | null
          cargo_nivel?: string | null
          data_admissao?: string | null
          data_desligamento?: string | null
          departamento?: string | null
          email?: string | null
          matricula?: string | null
          nome?: string
          nome_social?: string | null
          origem_atualizado_em?: string | null
          origem_id?: string
          sincronizacao_erro?: string | null
          sincronizado_em?: string
          status?: string
          supervisor_origem_id?: string | null
        }
        Relationships: []
      }
      rh_colaboradores_espelho_estado: {
        Row: {
          id: boolean
          origem_max_atualizado_em: string | null
          origem_total: number | null
          sincronizado_em: string | null
          ultimo_erro: string | null
          verificado_em: string
        }
        Insert: {
          id?: boolean
          origem_max_atualizado_em?: string | null
          origem_total?: number | null
          sincronizado_em?: string | null
          ultimo_erro?: string | null
          verificado_em?: string
        }
        Update: {
          id?: boolean
          origem_max_atualizado_em?: string | null
          origem_total?: number | null
          sincronizado_em?: string | null
          ultimo_erro?: string | null
          verificado_em?: string
        }
        Relationships: []
      }
      agents: {
        Row: {
          avatar_url: string | null
          colaborador_origem_id: string | null
          created_at: string
          department: string | null
          email: string | null
          extension: string
          id: string
          name: string
          status: string
          updated_at: string
          version: number
        }
        Insert: {
          avatar_url?: string | null
          colaborador_origem_id?: string | null
          created_at?: string
          department?: string | null
          email?: string | null
          extension: string
          id?: string
          name: string
          status?: string
          updated_at?: string
          version?: number
        }
        Update: {
          avatar_url?: string | null
          colaborador_origem_id?: string | null
          created_at?: string
          department?: string | null
          email?: string | null
          extension?: string
          id?: string
          name?: string
          status?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      ai_call_triage: {
        Row: {
          created_at: string
          created_by: string
          follow_up_callback_id: string | null
          id: string
          key_topics: string[]
          sentiment: string | null
          transcript_excerpt: string | null
          transcript_hash: string
          triage: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string
          follow_up_callback_id?: string | null
          id?: string
          key_topics?: string[]
          sentiment?: string | null
          transcript_excerpt?: string | null
          transcript_hash: string
          triage: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          follow_up_callback_id?: string | null
          id?: string
          key_topics?: string[]
          sentiment?: string | null
          transcript_excerpt?: string | null
          transcript_hash?: string
          triage?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_call_triage_follow_up_callback_id_fkey"
            columns: ["follow_up_callback_id"]
            isOneToOne: false
            referencedRelation: "scheduled_callbacks"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          id: string
          ip_address: string | null
          resource_id: string | null
          resource_type: string
          user_agent: string | null
          user_email: string | null
          user_id: string | null
          user_role: string | null
        }
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          resource_id?: string | null
          resource_type: string
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
          user_role?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          id?: string
          ip_address?: string | null
          resource_id?: string | null
          resource_type?: string
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
          user_role?: string | null
        }
        Relationships: []
      }
      badges: {
        Row: {
          category: string
          created_at: string
          description: string
          icon: string
          id: string
          name: string
          points: number
          requirement_type: string
          requirement_value: number
          tier: string
        }
        Insert: {
          category?: string
          created_at?: string
          description: string
          icon?: string
          id?: string
          name: string
          points?: number
          requirement_type: string
          requirement_value: number
          tier?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          icon?: string
          id?: string
          name?: string
          points?: number
          requirement_type?: string
          requirement_value?: number
          tier?: string
        }
        Relationships: []
      }
      barge_in_sessions: {
        Row: {
          agent_name: string
          call_session_id: string
          created_at: string
          ended_at: string | null
          id: string
          started_at: string
          status: string
          supervisor_name: string
        }
        Insert: {
          agent_name: string
          call_session_id: string
          created_at?: string
          ended_at?: string | null
          id?: string
          started_at?: string
          status?: string
          supervisor_name: string
        }
        Update: {
          agent_name?: string
          call_session_id?: string
          created_at?: string
          ended_at?: string | null
          id?: string
          started_at?: string
          status?: string
          supervisor_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "barge_in_sessions_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_card_triggers: {
        Row: {
          battle_card_id: string
          created_at: string
          id: string
          is_active: boolean
          keyword: string
          match_type: string
        }
        Insert: {
          battle_card_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          keyword: string
          match_type?: string
        }
        Update: {
          battle_card_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          keyword?: string
          match_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "battle_card_triggers_battle_card_id_fkey"
            columns: ["battle_card_id"]
            isOneToOne: false
            referencedRelation: "battle_cards"
            referencedColumns: ["id"]
          },
        ]
      }
      battle_cards: {
        Row: {
          competitor_name: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          objection_responses: Json | null
          our_strengths: string[] | null
          talking_points: string[] | null
          their_weaknesses: string[] | null
          updated_at: string
        }
        Insert: {
          competitor_name: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          objection_responses?: Json | null
          our_strengths?: string[] | null
          talking_points?: string[] | null
          their_weaknesses?: string[] | null
          updated_at?: string
        }
        Update: {
          competitor_name?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          objection_responses?: Json | null
          our_strengths?: string[] | null
          talking_points?: string[] | null
          their_weaknesses?: string[] | null
          updated_at?: string
        }
        Relationships: []
      }
      bitrix_departments: {
        Row: {
          id: string
          last_sync_at: string | null
          name: string
          parent_id: string | null
        }
        Insert: {
          id: string
          last_sync_at?: string | null
          name: string
          parent_id?: string | null
        }
        Update: {
          id?: string
          last_sync_at?: string | null
          name?: string
          parent_id?: string | null
        }
        Relationships: []
      }
      bitrix_users: {
        Row: {
          active: boolean | null
          colaborador_origem_id: string | null
          email: string | null
          id: string
          last_name: string | null
          last_sync_at: string | null
          name: string
          personal_phone: string | null
          work_phone: string | null
        }
        Insert: {
          active?: boolean | null
          colaborador_origem_id?: string | null
          email?: string | null
          id: string
          last_name?: string | null
          last_sync_at?: string | null
          name: string
          personal_phone?: string | null
          work_phone?: string | null
        }
        Update: {
          active?: boolean | null
          colaborador_origem_id?: string | null
          email?: string | null
          id?: string
          last_name?: string | null
          last_sync_at?: string | null
          name?: string
          personal_phone?: string | null
          work_phone?: string | null
        }
        Relationships: []
      }
      blocked_access_logs: {
        Row: {
          city: string | null
          country: string | null
          country_code: string | null
          created_at: string
          id: string
          ip_address: string
          reason: string
          user_agent: string | null
          user_email: string | null
          user_id: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string
          id?: string
          ip_address: string
          reason: string
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          country_code?: string | null
          created_at?: string
          id?: string
          ip_address?: string
          reason?: string
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      bot_conversations: {
        Row: {
          bot_response: string
          confidence: number | null
          conversation_id: string
          created_at: string
          handoff_reason: string | null
          handoff_triggered: boolean | null
          id: string
          intent: string | null
          model_used: string | null
          response_time_ms: number | null
          suggested_articles: string[] | null
          user_message: string
        }
        Insert: {
          bot_response: string
          confidence?: number | null
          conversation_id: string
          created_at?: string
          handoff_reason?: string | null
          handoff_triggered?: boolean | null
          id?: string
          intent?: string | null
          model_used?: string | null
          response_time_ms?: number | null
          suggested_articles?: string[] | null
          user_message: string
        }
        Update: {
          bot_response?: string
          confidence?: number | null
          conversation_id?: string
          created_at?: string
          handoff_reason?: string | null
          handoff_triggered?: boolean | null
          id?: string
          intent?: string | null
          model_used?: string | null
          response_time_ms?: number | null
          suggested_articles?: string[] | null
          user_message?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_conversations_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_enrollments: {
        Row: {
          agent_name: string | null
          cadence_id: string
          completed_at: string | null
          contact_id: string | null
          created_at: string
          current_step: number
          deal_id: string | null
          id: string
          next_action_at: string | null
          paused_reason: string | null
          status: string
          updated_at: string
        }
        Insert: {
          agent_name?: string | null
          cadence_id: string
          completed_at?: string | null
          contact_id?: string | null
          created_at?: string
          current_step?: number
          deal_id?: string | null
          id?: string
          next_action_at?: string | null
          paused_reason?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          agent_name?: string | null
          cadence_id?: string
          completed_at?: string | null
          contact_id?: string | null
          created_at?: string
          current_step?: number
          deal_id?: string | null
          id?: string
          next_action_at?: string | null
          paused_reason?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cadence_enrollments_cadence_id_fkey"
            columns: ["cadence_id"]
            isOneToOne: false
            referencedRelation: "cadences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_enrollments_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_enrollments_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_step_runs: {
        Row: {
          cadence_id: string
          created_at: string
          detail: string | null
          enrollment_id: string
          id: string
          status: string
          step_id: string | null
          step_order: number
          step_type: string
        }
        Insert: {
          cadence_id: string
          created_at?: string
          detail?: string | null
          enrollment_id: string
          id?: string
          status: string
          step_id?: string | null
          step_order: number
          step_type: string
        }
        Update: {
          cadence_id?: string
          created_at?: string
          detail?: string | null
          enrollment_id?: string
          id?: string
          status?: string
          step_id?: string | null
          step_order?: number
          step_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "cadence_step_runs_cadence_id_fkey"
            columns: ["cadence_id"]
            isOneToOne: false
            referencedRelation: "cadences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_step_runs_enrollment_id_fkey"
            columns: ["enrollment_id"]
            isOneToOne: false
            referencedRelation: "cadence_enrollments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cadence_step_runs_step_id_fkey"
            columns: ["step_id"]
            isOneToOne: false
            referencedRelation: "cadence_steps"
            referencedColumns: ["id"]
          },
        ]
      }
      cadence_steps: {
        Row: {
          body: string | null
          cadence_id: string
          created_at: string
          delay_days: number
          delay_hours: number
          id: string
          metadata: Json | null
          step_order: number
          step_type: string
          subject: string | null
        }
        Insert: {
          body?: string | null
          cadence_id: string
          created_at?: string
          delay_days?: number
          delay_hours?: number
          id?: string
          metadata?: Json | null
          step_order: number
          step_type: string
          subject?: string | null
        }
        Update: {
          body?: string | null
          cadence_id?: string
          created_at?: string
          delay_days?: number
          delay_hours?: number
          id?: string
          metadata?: Json | null
          step_order?: number
          step_type?: string
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cadence_steps_cadence_id_fkey"
            columns: ["cadence_id"]
            isOneToOne: false
            referencedRelation: "cadences"
            referencedColumns: ["id"]
          },
        ]
      }
      cadences: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
          version: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
          version?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      call_alerts: {
        Row: {
          alert_type: string
          call_session_id: string
          created_at: string
          id: string
          is_read: boolean
          message: string
          severity: string
          title: string
        }
        Insert: {
          alert_type: string
          call_session_id: string
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          severity?: string
          title: string
        }
        Update: {
          alert_type?: string
          call_session_id?: string
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          severity?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_alerts_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      call_analyses: {
        Row: {
          call_session_id: string
          created_at: string
          emotion: string | null
          id: string
          message_analyzed: string | null
          risk_alert: string | null
          sentiment: string | null
          speaker_role: string | null
          suggestion: string | null
          urgency: string | null
        }
        Insert: {
          call_session_id: string
          created_at?: string
          emotion?: string | null
          id?: string
          message_analyzed?: string | null
          risk_alert?: string | null
          sentiment?: string | null
          speaker_role?: string | null
          suggestion?: string | null
          urgency?: string | null
        }
        Update: {
          call_session_id?: string
          created_at?: string
          emotion?: string | null
          id?: string
          message_analyzed?: string | null
          risk_alert?: string | null
          sentiment?: string | null
          speaker_role?: string | null
          suggestion?: string | null
          urgency?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "call_analyses_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      call_control_audit_logs: {
        Row: {
          call_session_id: string | null
          created_at: string
          details: Json | null
          event_type: string
          id: string
          source: string
        }
        Insert: {
          call_session_id?: string | null
          created_at?: string
          details?: Json | null
          event_type: string
          id?: string
          source: string
        }
        Update: {
          call_session_id?: string | null
          created_at?: string
          details?: Json | null
          event_type?: string
          id?: string
          source?: string
        }
        Relationships: []
      }
      call_flows: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          flow_data: Json
          id: string
          is_active: boolean
          is_default: boolean
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          flow_data?: Json
          id?: string
          is_active?: boolean
          is_default?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          flow_data?: Json
          id?: string
          is_active?: boolean
          is_default?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      call_key_moments: {
        Row: {
          call_session_id: string
          confidence: number | null
          created_at: string
          id: string
          metadata: Json | null
          moment_type: string
          quote: string
          speaker: string | null
          timestamp_seconds: number
        }
        Insert: {
          call_session_id: string
          confidence?: number | null
          created_at?: string
          id?: string
          metadata?: Json | null
          moment_type: string
          quote: string
          speaker?: string | null
          timestamp_seconds?: number
        }
        Update: {
          call_session_id?: string
          confidence?: number | null
          created_at?: string
          id?: string
          metadata?: Json | null
          moment_type?: string
          quote?: string
          speaker?: string | null
          timestamp_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "call_key_moments_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      call_park_orbits: {
        Row: {
          announce_slot: boolean
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          moh_prompt_id: string | null
          name: string
          park_timeout_seconds: number
          slot_end: number
          slot_start: number
          timeout_action: string
          timeout_target: string | null
          updated_at: string
        }
        Insert: {
          announce_slot?: boolean
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          moh_prompt_id?: string | null
          name: string
          park_timeout_seconds?: number
          slot_end?: number
          slot_start?: number
          timeout_action?: string
          timeout_target?: string | null
          updated_at?: string
        }
        Update: {
          announce_slot?: boolean
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          moh_prompt_id?: string | null
          name?: string
          park_timeout_seconds?: number
          slot_end?: number
          slot_start?: number
          timeout_action?: string
          timeout_target?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_park_orbits_moh_prompt_id_fkey"
            columns: ["moh_prompt_id"]
            isOneToOne: false
            referencedRelation: "queue_audio_prompts"
            referencedColumns: ["id"]
          },
        ]
      }
      call_playlists: {
        Row: {
          auto_query: Json | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_shared: boolean
          name: string
          owner_agent_name: string | null
          playlist_type: string
          shared_with: string[] | null
          updated_at: string
        }
        Insert: {
          auto_query?: Json | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_shared?: boolean
          name: string
          owner_agent_name?: string | null
          playlist_type?: string
          shared_with?: string[] | null
          updated_at?: string
        }
        Update: {
          auto_query?: Json | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_shared?: boolean
          name?: string
          owner_agent_name?: string | null
          playlist_type?: string
          shared_with?: string[] | null
          updated_at?: string
        }
        Relationships: []
      }
      call_quality_metrics: {
        Row: {
          agent_name: string | null
          call_session_id: string | null
          channel: string
          created_at: string
          id: string
          jitter_avg_ms: number | null
          jitter_max_ms: number | null
          mos_avg: number | null
          mos_min: number | null
          packet_loss_pct: number | null
          quality_label: string | null
          raw_samples: Json | null
          rtt_avg_ms: number | null
          rtt_max_ms: number | null
          samples_count: number
          updated_at: string
        }
        Insert: {
          agent_name?: string | null
          call_session_id?: string | null
          channel?: string
          created_at?: string
          id?: string
          jitter_avg_ms?: number | null
          jitter_max_ms?: number | null
          mos_avg?: number | null
          mos_min?: number | null
          packet_loss_pct?: number | null
          quality_label?: string | null
          raw_samples?: Json | null
          rtt_avg_ms?: number | null
          rtt_max_ms?: number | null
          samples_count?: number
          updated_at?: string
        }
        Update: {
          agent_name?: string | null
          call_session_id?: string | null
          channel?: string
          created_at?: string
          id?: string
          jitter_avg_ms?: number | null
          jitter_max_ms?: number | null
          mos_avg?: number | null
          mos_min?: number | null
          packet_loss_pct?: number | null
          quality_label?: string | null
          raw_samples?: Json | null
          rtt_avg_ms?: number | null
          rtt_max_ms?: number | null
          samples_count?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_quality_metrics_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      call_queue_members: {
        Row: {
          agent_id: string
          created_at: string
          id: string
          is_active: boolean
          penalty: number
          queue_id: string
          updated_at: string
        }
        Insert: {
          agent_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          penalty?: number
          queue_id: string
          updated_at?: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          penalty?: number
          queue_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_queue_members_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_queue_members_queue_id_fkey"
            columns: ["queue_id"]
            isOneToOne: false
            referencedRelation: "call_queues"
            referencedColumns: ["id"]
          },
        ]
      }
      call_queues: {
        Row: {
          announce_hold_time: boolean
          announce_interval_seconds: number
          announce_position: boolean
          created_at: string
          created_by: string | null
          description: string | null
          greeting_enabled: boolean
          greeting_prompt_id: string | null
          id: string
          is_active: boolean
          max_queue_size: number
          max_wait_seconds: number
          moh_enabled: boolean
          moh_prompt_id: string | null
          moh_url: string | null
          name: string
          overflow_action: string
          overflow_prompt_id: string | null
          overflow_queue_id: string | null
          periodic_prompt_id: string | null
          priority: number
          ring_timeout_seconds: number
          strategy: string
          updated_at: string
          wrap_up_seconds: number
        }
        Insert: {
          announce_hold_time?: boolean
          announce_interval_seconds?: number
          announce_position?: boolean
          created_at?: string
          created_by?: string | null
          description?: string | null
          greeting_enabled?: boolean
          greeting_prompt_id?: string | null
          id?: string
          is_active?: boolean
          max_queue_size?: number
          max_wait_seconds?: number
          moh_enabled?: boolean
          moh_prompt_id?: string | null
          moh_url?: string | null
          name: string
          overflow_action?: string
          overflow_prompt_id?: string | null
          overflow_queue_id?: string | null
          periodic_prompt_id?: string | null
          priority?: number
          ring_timeout_seconds?: number
          strategy?: string
          updated_at?: string
          wrap_up_seconds?: number
        }
        Update: {
          announce_hold_time?: boolean
          announce_interval_seconds?: number
          announce_position?: boolean
          created_at?: string
          created_by?: string | null
          description?: string | null
          greeting_enabled?: boolean
          greeting_prompt_id?: string | null
          id?: string
          is_active?: boolean
          max_queue_size?: number
          max_wait_seconds?: number
          moh_enabled?: boolean
          moh_prompt_id?: string | null
          moh_url?: string | null
          name?: string
          overflow_action?: string
          overflow_prompt_id?: string | null
          overflow_queue_id?: string | null
          periodic_prompt_id?: string | null
          priority?: number
          ring_timeout_seconds?: number
          strategy?: string
          updated_at?: string
          wrap_up_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "call_queues_greeting_prompt_id_fkey"
            columns: ["greeting_prompt_id"]
            isOneToOne: false
            referencedRelation: "queue_audio_prompts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_queues_moh_prompt_id_fkey"
            columns: ["moh_prompt_id"]
            isOneToOne: false
            referencedRelation: "queue_audio_prompts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_queues_overflow_prompt_id_fkey"
            columns: ["overflow_prompt_id"]
            isOneToOne: false
            referencedRelation: "queue_audio_prompts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_queues_overflow_queue_id_fkey"
            columns: ["overflow_queue_id"]
            isOneToOne: false
            referencedRelation: "call_queues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_queues_periodic_prompt_id_fkey"
            columns: ["periodic_prompt_id"]
            isOneToOne: false
            referencedRelation: "queue_audio_prompts"
            referencedColumns: ["id"]
          },
        ]
      }
      call_recordings: {
        Row: {
          atendente_ref: string | null
          call_session_id: string | null
          conference_id: string | null
          created_at: string
          duration_seconds: number | null
          file_path: string
          file_size_bytes: number | null
          id: string
          participant_count: number | null
          recorded_at: string
          sha256: string | null
          source: string
        }
        Insert: {
          atendente_ref?: string | null
          call_session_id?: string | null
          conference_id?: string | null
          created_at?: string
          duration_seconds?: number | null
          file_path: string
          file_size_bytes?: number | null
          id?: string
          participant_count?: number | null
          recorded_at?: string
          sha256?: string | null
          source?: string
        }
        Update: {
          atendente_ref?: string | null
          call_session_id?: string | null
          conference_id?: string | null
          created_at?: string
          duration_seconds?: number | null
          file_path?: string
          file_size_bytes?: number | null
          id?: string
          participant_count?: number | null
          recorded_at?: string
          sha256?: string | null
          source?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_recordings_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      call_records: {
        Row: {
          agent_id: string | null
          agent_name: string | null
          contact_id: string | null
          contact_name: string
          contact_phone: string
          duration: number | null
          id: string
          notes: string | null
          recording_url: string | null
          status: string
          timestamp: string
          transcription: string | null
          type: string
        }
        Insert: {
          agent_id?: string | null
          agent_name?: string | null
          contact_id?: string | null
          contact_name: string
          contact_phone: string
          duration?: number | null
          id?: string
          notes?: string | null
          recording_url?: string | null
          status: string
          timestamp?: string
          transcription?: string | null
          type: string
        }
        Update: {
          agent_id?: string | null
          agent_name?: string | null
          contact_id?: string | null
          contact_name?: string
          contact_phone?: string
          duration?: number | null
          id?: string
          notes?: string | null
          recording_url?: string | null
          status?: string
          timestamp?: string
          transcription?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_records_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      call_scorecards: {
        Row: {
          agent_name: string | null
          ai_generated: boolean
          call_session_id: string
          created_at: string
          feedback: string | null
          id: string
          max_total: number | null
          reviewer_email: string | null
          reviewer_id: string | null
          status: string
          template_id: string
          total_score: number | null
          updated_at: string
        }
        Insert: {
          agent_name?: string | null
          ai_generated?: boolean
          call_session_id: string
          created_at?: string
          feedback?: string | null
          id?: string
          max_total?: number | null
          reviewer_email?: string | null
          reviewer_id?: string | null
          status?: string
          template_id: string
          total_score?: number | null
          updated_at?: string
        }
        Update: {
          agent_name?: string | null
          ai_generated?: boolean
          call_session_id?: string
          created_at?: string
          feedback?: string | null
          id?: string
          max_total?: number | null
          reviewer_email?: string | null
          reviewer_id?: string | null
          status?: string
          template_id?: string
          total_score?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_scorecards_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_scorecards_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "scorecard_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      call_sessions: {
        Row: {
          agent_name: string | null
          atendente_ref: string | null
          bitrix_call_id: string | null
          caller_name: string | null
          caller_phone: string | null
          cliente_singu_contato_id: string | null
          cliente_singu_empresa_id: string | null
          contact_id: string | null
          created_at: string
          deal_id: string | null
          direction: string | null
          duration_seconds: number | null
          ended_at: string | null
          hold_count: number | null
          hold_time_seconds: number | null
          id: string
          origem_detalhe: Json | null
          origem_ref: string | null
          origem_sistema: string | null
          started_at: string
          status: string | null
        }
        Insert: {
          agent_name?: string | null
          atendente_ref?: string | null
          bitrix_call_id?: string | null
          caller_name?: string | null
          caller_phone?: string | null
          cliente_singu_contato_id?: string | null
          cliente_singu_empresa_id?: string | null
          contact_id?: string | null
          created_at?: string
          deal_id?: string | null
          direction?: string | null
          duration_seconds?: number | null
          ended_at?: string | null
          hold_count?: number | null
          hold_time_seconds?: number | null
          id?: string
          origem_detalhe?: Json | null
          origem_ref?: string | null
          origem_sistema?: string | null
          started_at?: string
          status?: string | null
        }
        Update: {
          agent_name?: string | null
          atendente_ref?: string | null
          bitrix_call_id?: string | null
          caller_name?: string | null
          caller_phone?: string | null
          cliente_singu_contato_id?: string | null
          cliente_singu_empresa_id?: string | null
          contact_id?: string | null
          created_at?: string
          deal_id?: string | null
          direction?: string | null
          duration_seconds?: number | null
          ended_at?: string | null
          hold_count?: number | null
          hold_time_seconds?: number | null
          id?: string
          origem_detalhe?: Json | null
          origem_ref?: string | null
          origem_sistema?: string | null
          started_at?: string
          status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "call_sessions_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_sessions_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      call_summaries: {
        Row: {
          agent_performance_score: number | null
          call_session_id: string
          created_at: string
          customer_satisfaction: number | null
          id: string
          main_topics: string[] | null
          next_steps: string[] | null
          overall_sentiment: string | null
          summary: string | null
          translated_summary: Json | null
        }
        Insert: {
          agent_performance_score?: number | null
          call_session_id: string
          created_at?: string
          customer_satisfaction?: number | null
          id?: string
          main_topics?: string[] | null
          next_steps?: string[] | null
          overall_sentiment?: string | null
          summary?: string | null
          translated_summary?: Json | null
        }
        Update: {
          agent_performance_score?: number | null
          call_session_id?: string
          created_at?: string
          customer_satisfaction?: number | null
          id?: string
          main_topics?: string[] | null
          next_steps?: string[] | null
          overall_sentiment?: string | null
          summary?: string | null
          translated_summary?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "call_summaries_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      call_transcriptions: {
        Row: {
          call_session_id: string | null
          created_at: string
          end_time: number | null
          gravacao_id: string | null
          id: string
          speaker: string
          start_time: number | null
          text: string
        }
        Insert: {
          call_session_id?: string | null
          created_at?: string
          end_time?: number | null
          gravacao_id?: string | null
          id?: string
          speaker: string
          start_time?: number | null
          text: string
        }
        Update: {
          call_session_id?: string | null
          created_at?: string
          end_time?: number | null
          gravacao_id?: string | null
          id?: string
          speaker?: string
          start_time?: number | null
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_transcriptions_gravacao_id_fkey"
            columns: ["gravacao_id"]
            isOneToOne: false
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_transcriptions_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      call_transcripts_searchable: {
        Row: {
          agent_name: string | null
          call_session_id: string
          created_at: string
          duration_seconds: number | null
          full_text: string
          id: string
          search_vector: unknown
          updated_at: string
        }
        Insert: {
          agent_name?: string | null
          call_session_id: string
          created_at?: string
          duration_seconds?: number | null
          full_text: string
          id?: string
          search_vector?: unknown
          updated_at?: string
        }
        Update: {
          agent_name?: string | null
          call_session_id?: string
          created_at?: string
          duration_seconds?: number | null
          full_text?: string
          id?: string
          search_vector?: unknown
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_transcripts_searchable_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: true
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      call_translations: {
        Row: {
          call_session_id: string
          confidence: number | null
          created_at: string
          detected_lang: string | null
          id: string
          latency_ms: number | null
          model_used: string | null
          original_text: string
          segment_id: string | null
          source_lang: string
          speaker: string
          target_lang: string
          translated_text: string
        }
        Insert: {
          call_session_id: string
          confidence?: number | null
          created_at?: string
          detected_lang?: string | null
          id?: string
          latency_ms?: number | null
          model_used?: string | null
          original_text: string
          segment_id?: string | null
          source_lang: string
          speaker: string
          target_lang: string
          translated_text: string
        }
        Update: {
          call_session_id?: string
          confidence?: number | null
          created_at?: string
          detected_lang?: string | null
          id?: string
          latency_ms?: number | null
          model_used?: string | null
          original_text?: string
          segment_id?: string | null
          source_lang?: string
          speaker?: string
          target_lang?: string
          translated_text?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_translations_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      calling_hours_config: {
        Row: {
          created_at: string
          holidays_allowed: boolean
          id: string
          is_active: boolean
          region_code: string
          region_name: string
          saturday_end: string | null
          saturday_start: string | null
          sunday_allowed: boolean
          sunday_end: string | null
          sunday_start: string | null
          timezone: string
          updated_at: string
          weekday_end: string
          weekday_start: string
        }
        Insert: {
          created_at?: string
          holidays_allowed?: boolean
          id?: string
          is_active?: boolean
          region_code: string
          region_name: string
          saturday_end?: string | null
          saturday_start?: string | null
          sunday_allowed?: boolean
          sunday_end?: string | null
          sunday_start?: string | null
          timezone?: string
          updated_at?: string
          weekday_end?: string
          weekday_start?: string
        }
        Update: {
          created_at?: string
          holidays_allowed?: boolean
          id?: string
          is_active?: boolean
          region_code?: string
          region_name?: string
          saturday_end?: string | null
          saturday_start?: string | null
          sunday_allowed?: boolean
          sunday_end?: string | null
          sunday_start?: string | null
          timezone?: string
          updated_at?: string
          weekday_end?: string
          weekday_start?: string
        }
        Relationships: []
      }
      chat_sessions: {
        Row: {
          conversation_id: string | null
          created_at: string
          device_info: Json | null
          id: string
          ip_address: string | null
          is_active: boolean | null
          last_seen_at: string | null
          origin_url: string | null
          referrer: string | null
          user_agent: string | null
          visitor_email: string | null
          visitor_name: string | null
          visitor_token: string
        }
        Insert: {
          conversation_id?: string | null
          created_at?: string
          device_info?: Json | null
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_seen_at?: string | null
          origin_url?: string | null
          referrer?: string | null
          user_agent?: string | null
          visitor_email?: string | null
          visitor_name?: string | null
          visitor_token: string
        }
        Update: {
          conversation_id?: string | null
          created_at?: string
          device_info?: Json | null
          id?: string
          ip_address?: string | null
          is_active?: boolean | null
          last_seen_at?: string | null
          origin_url?: string | null
          referrer?: string | null
          user_agent?: string | null
          visitor_email?: string | null
          visitor_name?: string | null
          visitor_token?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_sessions_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      churn_risk_signals: {
        Row: {
          account_id: string
          created_at: string
          description: string
          detected_at: string
          evidence: Json | null
          id: string
          is_active: boolean
          resolution_notes: string | null
          resolved_at: string | null
          resolved_by: string | null
          score_delta: number
          severity: string
          signal_type: string
        }
        Insert: {
          account_id: string
          created_at?: string
          description: string
          detected_at?: string
          evidence?: Json | null
          id?: string
          is_active?: boolean
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          score_delta?: number
          severity?: string
          signal_type: string
        }
        Update: {
          account_id?: string
          created_at?: string
          description?: string
          detected_at?: string
          evidence?: Json | null
          id?: string
          is_active?: boolean
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          score_delta?: number
          severity?: string
          signal_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "churn_risk_signals_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      client_errors: {
        Row: {
          correlation_id: string | null
          error_type: string
          id: string
          message: string
          occurred_at: string
          resolved_at: string | null
          resolved_by: string | null
          route: string
          stack: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          correlation_id?: string | null
          error_type?: string
          id?: string
          message: string
          occurred_at?: string
          resolved_at?: string | null
          resolved_by?: string | null
          route: string
          stack?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          correlation_id?: string | null
          error_type?: string
          id?: string
          message?: string
          occurred_at?: string
          resolved_at?: string | null
          resolved_by?: string | null
          route?: string
          stack?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      coaching_assignments: {
        Row: {
          agent_name: string
          agent_response: string | null
          assigned_by: string | null
          assigner_name: string | null
          call_session_id: string | null
          completed_at: string | null
          created_at: string
          description: string | null
          due_at: string | null
          id: string
          priority: string
          scorecard_id: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          agent_name: string
          agent_response?: string | null
          assigned_by?: string | null
          assigner_name?: string | null
          call_session_id?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_at?: string | null
          id?: string
          priority?: string
          scorecard_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          agent_name?: string
          agent_response?: string | null
          assigned_by?: string | null
          assigner_name?: string | null
          call_session_id?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          due_at?: string | null
          id?: string
          priority?: string
          scorecard_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "coaching_assignments_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      coaching_recommendations: {
        Row: {
          action_items: string[] | null
          agent_id: string
          category: string
          completed_at: string | null
          created_at: string
          description: string
          id: string
          metrics_snapshot: Json | null
          priority: string
          reviewed_at: string | null
          status: string
          title: string
        }
        Insert: {
          action_items?: string[] | null
          agent_id: string
          category: string
          completed_at?: string | null
          created_at?: string
          description: string
          id?: string
          metrics_snapshot?: Json | null
          priority?: string
          reviewed_at?: string | null
          status?: string
          title: string
        }
        Update: {
          action_items?: string[] | null
          agent_id?: string
          category?: string
          completed_at?: string | null
          created_at?: string
          description?: string
          id?: string
          metrics_snapshot?: Json | null
          priority?: string
          reviewed_at?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "coaching_recommendations_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      coaching_timestamps: {
        Row: {
          agent_name: string | null
          call_session_id: string
          category: string | null
          created_at: string
          feedback_type: string
          id: string
          message: string
          severity: string
          timestamp_seconds: number
        }
        Insert: {
          agent_name?: string | null
          call_session_id: string
          category?: string | null
          created_at?: string
          feedback_type: string
          id?: string
          message: string
          severity?: string
          timestamp_seconds?: number
        }
        Update: {
          agent_name?: string | null
          call_session_id?: string
          category?: string | null
          created_at?: string
          feedback_type?: string
          id?: string
          message?: string
          severity?: string
          timestamp_seconds?: number
        }
        Relationships: [
          {
            foreignKeyName: "coaching_timestamps_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_rules: {
        Row: {
          applies_to: string
          category: string | null
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          message: string
          pattern: string
          required_disclaimer: string | null
          rule_name: string
          rule_type: string
          severity: string
          updated_at: string
        }
        Insert: {
          applies_to?: string
          category?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          message: string
          pattern: string
          required_disclaimer?: string | null
          rule_name: string
          rule_type: string
          severity?: string
          updated_at?: string
        }
        Update: {
          applies_to?: string
          category?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          message?: string
          pattern?: string
          required_disclaimer?: string | null
          rule_name?: string
          rule_type?: string
          severity?: string
          updated_at?: string
        }
        Relationships: []
      }
      compliance_settings: {
        Row: {
          created_at: string
          description: string | null
          id: string
          setting_key: string
          setting_value: Json
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key: string
          setting_value: Json
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          setting_key?: string
          setting_value?: Json
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      consent_history: {
        Row: {
          consent_given: boolean
          consent_method: string
          consent_text: string | null
          consent_type: string
          contact_id: string | null
          created_at: string
          expires_at: string | null
          id: string
          ip_address: string | null
          phone: string
          recorded_at: string
          recorded_by: string | null
          revoked_at: string | null
          user_agent: string | null
        }
        Insert: {
          consent_given: boolean
          consent_method: string
          consent_text?: string | null
          consent_type: string
          contact_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          ip_address?: string | null
          phone: string
          recorded_at?: string
          recorded_by?: string | null
          revoked_at?: string | null
          user_agent?: string | null
        }
        Update: {
          consent_given?: boolean
          consent_method?: string
          consent_text?: string | null
          consent_type?: string
          contact_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          ip_address?: string | null
          phone?: string
          recorded_at?: string
          recorded_by?: string | null
          revoked_at?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consent_history_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      consent_records: {
        Row: {
          channel: string
          consent_type: string
          contact_id: string | null
          created_at: string
          evidence: Json | null
          granted: boolean
          granted_at: string
          id: string
          ip_address: string | null
          notes: string | null
          phone: string | null
          recorded_by: string | null
          revoked_at: string | null
          source: string
          updated_at: string
          user_agent: string | null
        }
        Insert: {
          channel: string
          consent_type: string
          contact_id?: string | null
          created_at?: string
          evidence?: Json | null
          granted?: boolean
          granted_at?: string
          id?: string
          ip_address?: string | null
          notes?: string | null
          phone?: string | null
          recorded_by?: string | null
          revoked_at?: string | null
          source?: string
          updated_at?: string
          user_agent?: string | null
        }
        Update: {
          channel?: string
          consent_type?: string
          contact_id?: string | null
          created_at?: string
          evidence?: Json | null
          granted?: boolean
          granted_at?: string
          id?: string
          ip_address?: string | null
          notes?: string | null
          phone?: string | null
          recorded_by?: string | null
          revoked_at?: string | null
          source?: string
          updated_at?: string
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consent_records_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_alerts: {
        Row: {
          actioned_at: string | null
          actioned_by: string | null
          alert_type: string
          contact_id: string
          created_at: string
          id: string
          is_actioned: boolean
          is_read: boolean
          message: string
          severity: string
          title: string
          trigger_data: Json | null
        }
        Insert: {
          actioned_at?: string | null
          actioned_by?: string | null
          alert_type: string
          contact_id: string
          created_at?: string
          id?: string
          is_actioned?: boolean
          is_read?: boolean
          message: string
          severity?: string
          title: string
          trigger_data?: Json | null
        }
        Update: {
          actioned_at?: string | null
          actioned_by?: string | null
          alert_type?: string
          contact_id?: string
          created_at?: string
          id?: string
          is_actioned?: boolean
          is_read?: boolean
          message?: string
          severity?: string
          title?: string
          trigger_data?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_alerts_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_engagement_patterns: {
        Row: {
          answer_rate: number | null
          avg_call_duration_seconds: number | null
          best_day_of_week: number | null
          best_hour: number | null
          computed_at: string
          contact_id: string
          created_at: string
          daily_distribution: Json | null
          hourly_distribution: Json | null
          id: string
          last_answered_at: string | null
          last_attempt_at: string | null
          total_answered: number
          timezone: string | null
          total_attempts: number
          updated_at: string
        }
        Insert: {
          answer_rate?: number | null
          avg_call_duration_seconds?: number | null
          best_day_of_week?: number | null
          best_hour?: number | null
          computed_at?: string
          contact_id: string
          created_at?: string
          daily_distribution?: Json | null
          hourly_distribution?: Json | null
          id?: string
          last_answered_at?: string | null
          last_attempt_at?: string | null
          total_answered?: number
          timezone?: string | null
          total_attempts?: number
          updated_at?: string
        }
        Update: {
          answer_rate?: number | null
          avg_call_duration_seconds?: number | null
          best_day_of_week?: number | null
          best_hour?: number | null
          computed_at?: string
          contact_id?: string
          created_at?: string
          daily_distribution?: Json | null
          hourly_distribution?: Json | null
          id?: string
          last_answered_at?: string | null
          last_attempt_at?: string | null
          total_answered?: number
          timezone?: string | null
          total_attempts?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_engagement_patterns_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: true
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_interactions: {
        Row: {
          agent_name: string | null
          call_session_id: string | null
          contact_id: string
          created_at: string
          direction: string | null
          duration_seconds: number | null
          id: string
          interaction_type: string
          metadata: Json | null
          sentiment: string | null
          summary: string | null
          topics: string[] | null
          transcript: string | null
        }
        Insert: {
          agent_name?: string | null
          call_session_id?: string | null
          contact_id: string
          created_at?: string
          direction?: string | null
          duration_seconds?: number | null
          id?: string
          interaction_type?: string
          metadata?: Json | null
          sentiment?: string | null
          summary?: string | null
          topics?: string[] | null
          transcript?: string | null
        }
        Update: {
          agent_name?: string | null
          call_session_id?: string | null
          contact_id?: string
          created_at?: string
          direction?: string | null
          duration_seconds?: number | null
          id?: string
          interaction_type?: string
          metadata?: Json | null
          sentiment?: string | null
          summary?: string | null
          topics?: string[] | null
          transcript?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_interactions_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_interactions_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          account_id: string | null
          company: string | null
          created_at: string
          email: string | null
          external_id: string | null
          favorite: boolean | null
          id: string
          name: string
          notes: string | null
          personality_insights: Json | null
          phone: string | null
          position: string | null
          preferences: Json | null
          source: string | null
          tags: string[] | null
          updated_at: string
          version: number
        }
        Insert: {
          account_id?: string | null
          company?: string | null
          created_at?: string
          email?: string | null
          external_id?: string | null
          favorite?: boolean | null
          id?: string
          name: string
          notes?: string | null
          personality_insights?: Json | null
          phone?: string | null
          position?: string | null
          preferences?: Json | null
          source?: string | null
          tags?: string[] | null
          updated_at?: string
          version?: number
        }
        Update: {
          account_id?: string | null
          company?: string | null
          created_at?: string
          email?: string | null
          external_id?: string | null
          favorite?: boolean | null
          id?: string
          name?: string
          notes?: string | null
          personality_insights?: Json | null
          phone?: string | null
          position?: string | null
          preferences?: Json | null
          source?: string | null
          tags?: string[] | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "contacts_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_messages: {
        Row: {
          attachments: Json | null
          content: string
          content_type: string
          conversation_id: string
          created_at: string
          direction: string
          id: string
          is_private_note: boolean | null
          metadata: Json | null
          read_at: string | null
          sender_identifier: string | null
          sender_name: string | null
          sender_type: string
        }
        Insert: {
          attachments?: Json | null
          content: string
          content_type?: string
          conversation_id: string
          created_at?: string
          direction: string
          id?: string
          is_private_note?: boolean | null
          metadata?: Json | null
          read_at?: string | null
          sender_identifier?: string | null
          sender_name?: string | null
          sender_type: string
        }
        Update: {
          attachments?: Json | null
          content?: string
          content_type?: string
          conversation_id?: string
          created_at?: string
          direction?: string
          id?: string
          is_private_note?: boolean | null
          metadata?: Json | null
          read_at?: string | null
          sender_identifier?: string | null
          sender_name?: string | null
          sender_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          account_id: string | null
          assigned_agent_name: string | null
          channel: string
          contact_id: string | null
          created_at: string
          external_id: string | null
          external_metadata: Json | null
          first_response_at: string | null
          handoff_threshold: number | null
          id: string
          last_message_at: string | null
          priority: string
          resolved_at: string | null
          sla_breached: boolean | null
          sla_first_response_due_at: string | null
          sla_resolution_due_at: string | null
          status: string
          subject: string | null
          tags: string[] | null
          unread_count: number | null
          updated_at: string
        }
        Insert: {
          account_id?: string | null
          assigned_agent_name?: string | null
          channel: string
          contact_id?: string | null
          created_at?: string
          external_id?: string | null
          external_metadata?: Json | null
          first_response_at?: string | null
          handoff_threshold?: number | null
          id?: string
          last_message_at?: string | null
          priority?: string
          resolved_at?: string | null
          sla_breached?: boolean | null
          sla_first_response_due_at?: string | null
          sla_resolution_due_at?: string | null
          status?: string
          subject?: string | null
          tags?: string[] | null
          unread_count?: number | null
          updated_at?: string
        }
        Update: {
          account_id?: string | null
          assigned_agent_name?: string | null
          channel?: string
          contact_id?: string | null
          created_at?: string
          external_id?: string | null
          external_metadata?: Json | null
          first_response_at?: string | null
          handoff_threshold?: number | null
          id?: string
          last_message_at?: string | null
          priority?: string
          resolved_at?: string | null
          sla_breached?: boolean | null
          sla_first_response_due_at?: string | null
          sla_resolution_due_at?: string | null
          status?: string
          subject?: string | null
          tags?: string[] | null
          unread_count?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_field_suggestions: {
        Row: {
          applied_value: string | null
          call_session_id: string
          confidence: number | null
          contact_id: string | null
          created_at: string
          current_value: string | null
          field_name: string
          id: string
          reviewed_at: string | null
          reviewed_by: string | null
          source_quote: string | null
          status: string
          suggested_value: string
          updated_at: string
        }
        Insert: {
          applied_value?: string | null
          call_session_id: string
          confidence?: number | null
          contact_id?: string | null
          created_at?: string
          current_value?: string | null
          field_name: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_quote?: string | null
          status?: string
          suggested_value: string
          updated_at?: string
        }
        Update: {
          applied_value?: string | null
          call_session_id?: string
          confidence?: number | null
          contact_id?: string | null
          created_at?: string
          current_value?: string | null
          field_name?: string
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_quote?: string | null
          status?: string
          suggested_value?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "crm_field_suggestions_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "crm_field_suggestions_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      crm_sync_queue: {
        Row: {
          action: string
          attempts: number
          created_at: string
          id: string
          last_error: string | null
          max_attempts: number
          next_retry_at: string | null
          payload: Json
          status: string
          updated_at: string
        }
        Insert: {
          action: string
          attempts?: number
          created_at?: string
          id?: string
          last_error?: string | null
          max_attempts?: number
          next_retry_at?: string | null
          payload: Json
          status?: string
          updated_at?: string
        }
        Update: {
          action?: string
          attempts?: number
          created_at?: string
          id?: string
          last_error?: string | null
          max_attempts?: number
          next_retry_at?: string | null
          payload?: Json
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      cultural_hints: {
        Row: {
          context_type: string
          created_at: string
          hint_text: string
          id: string
          is_active: boolean
          locale: string
          severity: string
          updated_at: string
        }
        Insert: {
          context_type: string
          created_at?: string
          hint_text: string
          id?: string
          is_active?: boolean
          locale: string
          severity?: string
          updated_at?: string
        }
        Update: {
          context_type?: string
          created_at?: string
          hint_text?: string
          id?: string
          is_active?: boolean
          locale?: string
          severity?: string
          updated_at?: string
        }
        Relationships: []
      }
      customer_journey_stages: {
        Row: {
          color: string | null
          created_at: string
          description: string | null
          display_order: number
          entry_criteria: Json | null
          exit_criteria: Json | null
          id: string
          is_active: boolean
          stage_key: string
          stage_name: string
          updated_at: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          entry_criteria?: Json | null
          exit_criteria?: Json | null
          id?: string
          is_active?: boolean
          stage_key: string
          stage_name: string
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          entry_criteria?: Json | null
          exit_criteria?: Json | null
          id?: string
          is_active?: boolean
          stage_key?: string
          stage_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      dashboard_goals: {
        Row: {
          comparison_operator: string
          created_at: string
          critical_threshold: number
          id: string
          is_active: boolean
          metric_type: string
          name: string
          notify_on_critical: boolean
          notify_on_warning: boolean
          target_value: number
          updated_at: string
          warning_threshold: number
        }
        Insert: {
          comparison_operator?: string
          created_at?: string
          critical_threshold: number
          id?: string
          is_active?: boolean
          metric_type: string
          name: string
          notify_on_critical?: boolean
          notify_on_warning?: boolean
          target_value: number
          updated_at?: string
          warning_threshold: number
        }
        Update: {
          comparison_operator?: string
          created_at?: string
          critical_threshold?: number
          id?: string
          is_active?: boolean
          metric_type?: string
          name?: string
          notify_on_critical?: boolean
          notify_on_warning?: boolean
          target_value?: number
          updated_at?: string
          warning_threshold?: number
        }
        Relationships: []
      }
      data_lake_exports: {
        Row: {
          completed_at: string | null
          created_at: string
          dataset: string
          error_message: string | null
          expires_at: string
          file_path: string | null
          format: string
          id: string
          requested_by: string
          row_count: number | null
          since_date: string | null
          size_bytes: number | null
          status: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          dataset: string
          error_message?: string | null
          expires_at?: string
          file_path?: string | null
          format: string
          id?: string
          requested_by: string
          row_count?: number | null
          since_date?: string | null
          size_bytes?: number | null
          status?: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          dataset?: string
          error_message?: string | null
          expires_at?: string
          file_path?: string | null
          format?: string
          id?: string
          requested_by?: string
          row_count?: number | null
          since_date?: string | null
          size_bytes?: number | null
          status?: string
        }
        Relationships: []
      }
      deal_pipeline_snapshots: {
        Row: {
          created_at: string
          open_count: number
          snapshot_date: string
          total_value_cents: number
          updated_at: string
          weighted_value_cents: number
        }
        Insert: {
          created_at?: string
          open_count: number
          snapshot_date: string
          total_value_cents: number
          updated_at?: string
          weighted_value_cents: number
        }
        Update: {
          created_at?: string
          open_count?: number
          snapshot_date?: string
          total_value_cents?: number
          updated_at?: string
          weighted_value_cents?: number
        }
        Relationships: []
      }
      deal_revenue_snapshots: {
        Row: {
          created_at: string
          currency: string
          deal_id: string | null
          id: string
          occurred_at: string
          revenue_cents: number
        }
        Insert: {
          created_at?: string
          currency?: string
          deal_id?: string | null
          id?: string
          occurred_at?: string
          revenue_cents: number
        }
        Update: {
          created_at?: string
          currency?: string
          deal_id?: string | null
          id?: string
          occurred_at?: string
          revenue_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "deal_revenue_snapshots_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      deals: {
        Row: {
          contact_id: string | null
          created_at: string
          created_by: string | null
          currency: string
          expected_close_date: string | null
          external_id: string | null
          health_factors: Json | null
          health_score: number | null
          health_updated_at: string | null
          id: string
          name: string
          notes: string | null
          owner_agent_name: string | null
          probability: number
          source: string | null
          stage: string
          status: string
          updated_at: string
          value_cents: number
          version: number
        }
        Insert: {
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          expected_close_date?: string | null
          external_id?: string | null
          health_factors?: Json | null
          health_score?: number | null
          health_updated_at?: string | null
          id?: string
          name: string
          notes?: string | null
          owner_agent_name?: string | null
          probability?: number
          source?: string | null
          stage?: string
          status?: string
          updated_at?: string
          value_cents?: number
          version?: number
        }
        Update: {
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          expected_close_date?: string | null
          external_id?: string | null
          health_factors?: Json | null
          health_score?: number | null
          health_updated_at?: string | null
          id?: string
          name?: string
          notes?: string | null
          owner_agent_name?: string | null
          probability?: number
          source?: string | null
          stage?: string
          status?: string
          updated_at?: string
          value_cents?: number
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "deals_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      dialer_campaigns: {
        Row: {
          call_timeout_seconds: number
          completed_contacts: number | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          last_pacing_adjustment_at: string | null
          last_pacing_reason: string | null
          max_concurrent_calls: number
          max_pace: number
          min_pace: number
          mode: string
          name: string
          retry_attempts: number
          retry_delay_minutes: number
          status: string
          successful_contacts: number | null
          target_abandon_rate: number
          total_contacts: number | null
          updated_at: string
          working_hours_end: string | null
          working_hours_start: string | null
        }
        Insert: {
          call_timeout_seconds?: number
          completed_contacts?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          last_pacing_adjustment_at?: string | null
          last_pacing_reason?: string | null
          max_concurrent_calls?: number
          max_pace?: number
          min_pace?: number
          mode?: string
          name: string
          retry_attempts?: number
          retry_delay_minutes?: number
          status?: string
          successful_contacts?: number | null
          target_abandon_rate?: number
          total_contacts?: number | null
          updated_at?: string
          working_hours_end?: string | null
          working_hours_start?: string | null
        }
        Update: {
          call_timeout_seconds?: number
          completed_contacts?: number | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          last_pacing_adjustment_at?: string | null
          last_pacing_reason?: string | null
          max_concurrent_calls?: number
          max_pace?: number
          min_pace?: number
          mode?: string
          name?: string
          retry_attempts?: number
          retry_delay_minutes?: number
          status?: string
          successful_contacts?: number | null
          target_abandon_rate?: number
          total_contacts?: number | null
          updated_at?: string
          working_hours_end?: string | null
          working_hours_start?: string | null
        }
        Relationships: []
      }
      dialer_favorites: {
        Row: {
          created_at: string
          id: string
          label: string | null
          phone: string
          position: number
          tag: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          label?: string | null
          phone: string
          position?: number
          tag?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string | null
          phone?: string
          position?: number
          tag?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      dialer_queue: {
        Row: {
          assigned_agent: string | null
          attempts: number
          call_duration_seconds: number | null
          campaign_id: string
          contact_id: string | null
          created_at: string
          id: string
          last_attempt_at: string | null
          name: string | null
          next_attempt_at: string | null
          phone: string
          priority: number
          result: string | null
          result_notes: string | null
          status: string
          updated_at: string
        }
        Insert: {
          assigned_agent?: string | null
          attempts?: number
          call_duration_seconds?: number | null
          campaign_id: string
          contact_id?: string | null
          created_at?: string
          id?: string
          last_attempt_at?: string | null
          name?: string | null
          next_attempt_at?: string | null
          phone: string
          priority?: number
          result?: string | null
          result_notes?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          assigned_agent?: string | null
          attempts?: number
          call_duration_seconds?: number | null
          campaign_id?: string
          contact_id?: string | null
          created_at?: string
          id?: string
          last_attempt_at?: string | null
          name?: string | null
          next_attempt_at?: string | null
          phone?: string
          priority?: number
          result?: string | null
          result_notes?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "dialer_queue_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "dialer_campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dialer_queue_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      dnc_import_logs: {
        Row: {
          completed_at: string | null
          created_at: string
          duplicate_records: number
          error_details: Json | null
          failed_records: number
          file_name: string
          id: string
          imported_by: string | null
          imported_records: number
          started_at: string
          status: string
          total_records: number
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          duplicate_records?: number
          error_details?: Json | null
          failed_records?: number
          file_name: string
          id?: string
          imported_by?: string | null
          imported_records?: number
          started_at?: string
          status?: string
          total_records?: number
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          duplicate_records?: number
          error_details?: Json | null
          failed_records?: number
          file_name?: string
          id?: string
          imported_by?: string | null
          imported_records?: number
          started_at?: string
          status?: string
          total_records?: number
        }
        Relationships: []
      }
      dnc_list: {
        Row: {
          added_by: string | null
          created_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          notes: string | null
          phone: string
          phone_normalized: string
          reason: string
          removal_reason: string | null
          removed_at: string | null
          removed_by: string | null
          source: string
          updated_at: string
        }
        Insert: {
          added_by?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          notes?: string | null
          phone: string
          phone_normalized: string
          reason?: string
          removal_reason?: string | null
          removed_at?: string | null
          removed_by?: string | null
          source?: string
          updated_at?: string
        }
        Update: {
          added_by?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          notes?: string | null
          phone?: string
          phone_normalized?: string
          reason?: string
          removal_reason?: string | null
          removed_at?: string | null
          removed_by?: string | null
          source?: string
          updated_at?: string
        }
        Relationships: []
      }
      email_tickets: {
        Row: {
          body_html: string | null
          body_text: string | null
          cc_emails: string[] | null
          conversation_id: string
          created_at: string
          from_email: string
          headers: Json | null
          id: string
          in_reply_to: string | null
          message_id: string | null
          received_at: string
          subject: string
          thread_id: string | null
          to_emails: string[]
        }
        Insert: {
          body_html?: string | null
          body_text?: string | null
          cc_emails?: string[] | null
          conversation_id: string
          created_at?: string
          from_email: string
          headers?: Json | null
          id?: string
          in_reply_to?: string | null
          message_id?: string | null
          received_at?: string
          subject: string
          thread_id?: string | null
          to_emails: string[]
        }
        Update: {
          body_html?: string | null
          body_text?: string | null
          cc_emails?: string[] | null
          conversation_id?: string
          created_at?: string
          from_email?: string
          headers?: Json | null
          id?: string
          in_reply_to?: string | null
          message_id?: string | null
          received_at?: string
          subject?: string
          thread_id?: string | null
          to_emails?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "email_tickets_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      entity_versions: {
        Row: {
          change_summary: string | null
          changed_at: string
          changed_by: string | null
          data: Json
          entity_id: string
          entity_type: string
          id: string
          version_number: number
        }
        Insert: {
          change_summary?: string | null
          changed_at?: string
          changed_by?: string | null
          data?: Json
          entity_id: string
          entity_type: string
          id?: string
          version_number: number
        }
        Update: {
          change_summary?: string | null
          changed_at?: string
          changed_by?: string | null
          data?: Json
          entity_id?: string
          entity_type?: string
          id?: string
          version_number?: number
        }
        Relationships: []
      }
      fraud_signals: {
        Row: {
          agent_name: string | null
          call_session_id: string
          created_at: string
          description: string | null
          evidence: Json
          id: string
          resolution_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          risk_score: number
          severity: string
          signal_type: string
          status: string
          updated_at: string
        }
        Insert: {
          agent_name?: string | null
          call_session_id: string
          created_at?: string
          description?: string | null
          evidence?: Json
          id?: string
          resolution_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          risk_score?: number
          severity?: string
          signal_type: string
          status?: string
          updated_at?: string
        }
        Update: {
          agent_name?: string | null
          call_session_id?: string
          created_at?: string
          description?: string | null
          evidence?: Json
          id?: string
          resolution_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          risk_score?: number
          severity?: string
          signal_type?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fraud_signals_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      geo_access_logs: {
        Row: {
          action: string
          city: string | null
          country_code: string | null
          country_name: string | null
          created_at: string
          id: string
          ip_address: string
          reason: string | null
          region: string | null
          user_agent: string | null
          user_email: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          city?: string | null
          country_code?: string | null
          country_name?: string | null
          created_at?: string
          id?: string
          ip_address: string
          reason?: string | null
          region?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          city?: string | null
          country_code?: string | null
          country_name?: string | null
          created_at?: string
          id?: string
          ip_address?: string
          reason?: string | null
          region?: string | null
          user_agent?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      geo_restrictions: {
        Row: {
          country_code: string
          country_name: string
          created_at: string
          created_by: string | null
          id: string
          reason: string | null
          restriction_type: string
          updated_at: string
        }
        Insert: {
          country_code: string
          country_name: string
          created_at?: string
          created_by?: string | null
          id?: string
          reason?: string | null
          restriction_type: string
          updated_at?: string
        }
        Update: {
          country_code?: string
          country_name?: string
          created_at?: string
          created_by?: string | null
          id?: string
          reason?: string | null
          restriction_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      geo_settings: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          log_blocked_attempts: boolean
          mode: string
          notify_on_block: boolean
          updated_at: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          log_blocked_attempts?: boolean
          mode?: string
          notify_on_block?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          log_blocked_attempts?: boolean
          mode?: string
          notify_on_block?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      goal_violations: {
        Row: {
          actual_value: number
          created_at: string
          deviation_percentage: number | null
          goal_id: string
          goal_name: string
          id: string
          metric_type: string
          target_value: number
          threshold_type: string
        }
        Insert: {
          actual_value: number
          created_at?: string
          deviation_percentage?: number | null
          goal_id: string
          goal_name: string
          id?: string
          metric_type: string
          target_value: number
          threshold_type?: string
        }
        Update: {
          actual_value?: number
          created_at?: string
          deviation_percentage?: number | null
          goal_id?: string
          goal_name?: string
          id?: string
          metric_type?: string
          target_value?: number
          threshold_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "goal_violations_goal_id_fkey"
            columns: ["goal_id"]
            isOneToOne: false
            referencedRelation: "dashboard_goals"
            referencedColumns: ["id"]
          },
        ]
      }
      gravacao_escutas: {
        Row: {
          acesso: string | null
          finalidade: string
          gravacao_id: string
          id: string
          ligacao_id: string | null
          ouvida_em: string
          papel: string | null
          resultado: string
          usuario_email: string | null
          usuario_id: string
          usuario_nome: string | null
        }
        Insert: {
          acesso?: string | null
          finalidade?: string
          gravacao_id: string
          id?: string
          ligacao_id?: string | null
          ouvida_em?: string
          papel?: string | null
          resultado: string
          usuario_email?: string | null
          usuario_id: string
          usuario_nome?: string | null
        }
        Update: {
          acesso?: string | null
          finalidade?: string
          gravacao_id?: string
          id?: string
          ligacao_id?: string | null
          ouvida_em?: string
          papel?: string | null
          resultado?: string
          usuario_email?: string | null
          usuario_id?: string
          usuario_nome?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gravacao_escutas_gravacao_id_fkey"
            columns: ["gravacao_id"]
            isOneToOne: false
            referencedRelation: "call_recordings"
            referencedColumns: ["id"]
          },
        ]
      }
      gravacao_transcricoes: {
        Row: { gravacao_id: string; situacao: string }
        Insert: never
        Update: never
        Relationships: []
      }
      hold_alert_settings: {
        Row: {
          created_at: string
          critical_threshold_seconds: number
          enabled: boolean
          id: string
          notify_on_critical: boolean
          notify_on_warning: boolean
          updated_at: string
          warning_threshold_seconds: number
        }
        Insert: {
          created_at?: string
          critical_threshold_seconds?: number
          enabled?: boolean
          id?: string
          notify_on_critical?: boolean
          notify_on_warning?: boolean
          updated_at?: string
          warning_threshold_seconds?: number
        }
        Update: {
          created_at?: string
          critical_threshold_seconds?: number
          enabled?: boolean
          id?: string
          notify_on_critical?: boolean
          notify_on_warning?: boolean
          updated_at?: string
          warning_threshold_seconds?: number
        }
        Relationships: []
      }
      hold_events: {
        Row: {
          agent_name: string | null
          call_session_id: string | null
          created_at: string
          duration_seconds: number | null
          ended_at: string | null
          id: string
          started_at: string
        }
        Insert: {
          agent_name?: string | null
          call_session_id?: string | null
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          started_at?: string
        }
        Update: {
          agent_name?: string | null
          call_session_id?: string | null
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          started_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "hold_events_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      holidays: {
        Row: {
          created_at: string
          date: string
          id: string
          is_national: boolean
          name: string
          recurring: boolean
          region_code: string | null
        }
        Insert: {
          created_at?: string
          date: string
          id?: string
          is_national?: boolean
          name: string
          recurring?: boolean
          region_code?: string | null
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          is_national?: boolean
          name?: string
          recurring?: boolean
          region_code?: string | null
        }
        Relationships: []
      }
      hot_desking_stations: {
        Row: {
          auto_logout_at: string | null
          checked_in_at: string | null
          created_at: string
          current_user_name: string | null
          equipment: Json
          extension: string | null
          id: string
          is_available: boolean
          location: string | null
          station_name: string
          updated_at: string
        }
        Insert: {
          auto_logout_at?: string | null
          checked_in_at?: string | null
          created_at?: string
          current_user_name?: string | null
          equipment?: Json
          extension?: string | null
          id?: string
          is_available?: boolean
          location?: string | null
          station_name: string
          updated_at?: string
        }
        Update: {
          auto_logout_at?: string | null
          checked_in_at?: string | null
          created_at?: string
          current_user_name?: string | null
          equipment?: Json
          extension?: string | null
          id?: string
          is_available?: boolean
          location?: string | null
          station_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      index_drop_audit: {
        Row: {
          action: string
          admin_email: string | null
          admin_id: string | null
          created_at: string
          id: string
          index_name: string
          sql_generated: string
          table_name: string
        }
        Insert: {
          action?: string
          admin_email?: string | null
          admin_id?: string | null
          created_at?: string
          id?: string
          index_name: string
          sql_generated: string
          table_name: string
        }
        Update: {
          action?: string
          admin_email?: string | null
          admin_id?: string | null
          created_at?: string
          id?: string
          index_name?: string
          sql_generated?: string
          table_name?: string
        }
        Relationships: []
      }
      ia_uso_diario: {
        Row: { chamadas: number; dia: string; funcao: string; recusadas: number; teto: number }
        Insert: { chamadas?: number; dia: string; funcao: string; recusadas?: number; teto: number }
        Update: { chamadas?: number; dia?: string; funcao?: string; recusadas?: number; teto?: number }
        Relationships: []
      }
      ip_whitelist: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          ip_address: string
          is_cidr: boolean
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          ip_address: string
          is_cidr?: boolean
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          ip_address?: string
          is_cidr?: boolean
        }
        Relationships: []
      }
      kb_article_history: {
        Row: {
          article_id: string
          change_type: string
          changed_by: string | null
          created_at: string
          id: string
          new_content: string | null
          new_title: string | null
          previous_content: string | null
          previous_title: string | null
        }
        Insert: {
          article_id: string
          change_type: string
          changed_by?: string | null
          created_at?: string
          id?: string
          new_content?: string | null
          new_title?: string | null
          previous_content?: string | null
          previous_title?: string | null
        }
        Update: {
          article_id?: string
          change_type?: string
          changed_by?: string | null
          created_at?: string
          id?: string
          new_content?: string | null
          new_title?: string | null
          previous_content?: string | null
          previous_title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "kb_article_history_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "kb_articles"
            referencedColumns: ["id"]
          },
        ]
      }
      kb_article_views: {
        Row: {
          article_id: string
          conversation_id: string | null
          created_at: string
          id: string
          viewer_id: string | null
          viewer_type: string | null
          was_helpful: boolean | null
        }
        Insert: {
          article_id: string
          conversation_id?: string | null
          created_at?: string
          id?: string
          viewer_id?: string | null
          viewer_type?: string | null
          was_helpful?: boolean | null
        }
        Update: {
          article_id?: string
          conversation_id?: string | null
          created_at?: string
          id?: string
          viewer_id?: string | null
          viewer_type?: string | null
          was_helpful?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "kb_article_views_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "kb_articles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "kb_article_views_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      kb_articles: {
        Row: {
          author_email: string | null
          category_id: string | null
          content: string
          created_at: string
          embedding: string | null
          excerpt: string | null
          helpful_count: number | null
          id: string
          not_helpful_count: number | null
          published_at: string | null
          search_vector: unknown
          slug: string
          status: string
          tags: string[] | null
          title: string
          updated_at: string
          view_count: number | null
        }
        Insert: {
          author_email?: string | null
          category_id?: string | null
          content: string
          created_at?: string
          embedding?: string | null
          excerpt?: string | null
          helpful_count?: number | null
          id?: string
          not_helpful_count?: number | null
          published_at?: string | null
          search_vector?: unknown
          slug: string
          status?: string
          tags?: string[] | null
          title: string
          updated_at?: string
          view_count?: number | null
        }
        Update: {
          author_email?: string | null
          category_id?: string | null
          content?: string
          created_at?: string
          embedding?: string | null
          excerpt?: string | null
          helpful_count?: number | null
          id?: string
          not_helpful_count?: number | null
          published_at?: string | null
          search_vector?: unknown
          slug?: string
          status?: string
          tags?: string[] | null
          title?: string
          updated_at?: string
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "kb_articles_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "kb_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      kb_categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_published: boolean | null
          name: string
          parent_id: string | null
          slug: string
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_published?: boolean | null
          name: string
          parent_id?: string | null
          slug: string
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_published?: boolean | null
          name?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kb_categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "kb_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_completions: {
        Row: {
          agent_name: string
          completed_at: string
          id: string
          module_id: string
          notes: string | null
          score: number | null
        }
        Insert: {
          agent_name: string
          completed_at?: string
          id?: string
          module_id: string
          notes?: string | null
          score?: number | null
        }
        Update: {
          agent_name?: string
          completed_at?: string
          id?: string
          module_id?: string
          notes?: string | null
          score?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "learning_completions_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "learning_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      learning_modules: {
        Row: {
          category: string
          content_body: string | null
          content_type: string
          content_url: string | null
          created_at: string
          created_by: string | null
          description: string | null
          difficulty: string
          duration_minutes: number
          id: string
          is_active: boolean
          tags: string[] | null
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          content_body?: string | null
          content_type?: string
          content_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          difficulty?: string
          duration_minutes?: number
          id?: string
          is_active?: boolean
          tags?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          content_body?: string | null
          content_type?: string
          content_url?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          difficulty?: string
          duration_minutes?: number
          id?: string
          is_active?: boolean
          tags?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      live_assist_signals: {
        Row: {
          agent_name: string | null
          call_session_id: string
          confidence: number | null
          created_at: string
          id: string
          intent: string
          metadata: Json | null
          source: string
          speaker: string | null
          suggestion: string | null
          timestamp_seconds: number
          trigger_text: string | null
          used_at: string | null
          was_used: boolean | null
        }
        Insert: {
          agent_name?: string | null
          call_session_id: string
          confidence?: number | null
          created_at?: string
          id?: string
          intent: string
          metadata?: Json | null
          source?: string
          speaker?: string | null
          suggestion?: string | null
          timestamp_seconds?: number
          trigger_text?: string | null
          used_at?: string | null
          was_used?: boolean | null
        }
        Update: {
          agent_name?: string | null
          call_session_id?: string
          confidence?: number | null
          created_at?: string
          id?: string
          intent?: string
          metadata?: Json | null
          source?: string
          speaker?: string | null
          suggestion?: string | null
          timestamp_seconds?: number
          trigger_text?: string | null
          used_at?: string | null
          was_used?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "live_assist_signals_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      live_sentiment_snapshots: {
        Row: {
          call_session_id: string
          created_at: string
          emotion: string | null
          id: string
          metadata: Json | null
          score: number | null
          sentiment: string
          timestamp_seconds: number
          urgency: string | null
        }
        Insert: {
          call_session_id: string
          created_at?: string
          emotion?: string | null
          id?: string
          metadata?: Json | null
          score?: number | null
          sentiment: string
          timestamp_seconds?: number
          urgency?: string | null
        }
        Update: {
          call_session_id?: string
          created_at?: string
          emotion?: string | null
          id?: string
          metadata?: Json | null
          score?: number | null
          sentiment?: string
          timestamp_seconds?: number
          urgency?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "live_sentiment_snapshots_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      login_attempts: {
        Row: {
          created_at: string
          email: string
          id: string
          ip_address: string | null
          success: boolean
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          ip_address?: string | null
          success?: boolean
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          ip_address?: string | null
          success?: boolean
          user_agent?: string | null
        }
        Relationships: []
      }
      manager_alerts: {
        Row: {
          agent_name: string | null
          alert_type: string
          call_session_id: string | null
          created_at: string
          id: string
          is_resolved: boolean
          resolved_at: string | null
          resolved_by: string | null
          sentiment_score: number | null
          severity: string
          trigger_reason: string
        }
        Insert: {
          agent_name?: string | null
          alert_type?: string
          call_session_id?: string | null
          created_at?: string
          id?: string
          is_resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          sentiment_score?: number | null
          severity?: string
          trigger_reason: string
        }
        Update: {
          agent_name?: string | null
          alert_type?: string
          call_session_id?: string | null
          created_at?: string
          id?: string
          is_resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          sentiment_score?: number | null
          severity?: string
          trigger_reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "manager_alerts_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_summaries: {
        Row: {
          action_items: Json | null
          ai_confidence: number | null
          ai_model: string | null
          call_session_id: string
          created_at: string
          decisions: Json | null
          edited: boolean | null
          edited_at: string | null
          edited_by: string | null
          edited_content: Json | null
          error_message: string | null
          follow_up_reason: string | null
          follow_up_required: boolean | null
          generated_at: string | null
          generated_by: string | null
          id: string
          key_points: Json | null
          next_steps: Json | null
          participants_sentiment: Json | null
          shared_with: string[] | null
          status: string
          summary: string | null
          topics_discussed: string[] | null
          updated_at: string
        }
        Insert: {
          action_items?: Json | null
          ai_confidence?: number | null
          ai_model?: string | null
          call_session_id: string
          created_at?: string
          decisions?: Json | null
          edited?: boolean | null
          edited_at?: string | null
          edited_by?: string | null
          edited_content?: Json | null
          error_message?: string | null
          follow_up_reason?: string | null
          follow_up_required?: boolean | null
          generated_at?: string | null
          generated_by?: string | null
          id?: string
          key_points?: Json | null
          next_steps?: Json | null
          participants_sentiment?: Json | null
          shared_with?: string[] | null
          status?: string
          summary?: string | null
          topics_discussed?: string[] | null
          updated_at?: string
        }
        Update: {
          action_items?: Json | null
          ai_confidence?: number | null
          ai_model?: string | null
          call_session_id?: string
          created_at?: string
          decisions?: Json | null
          edited?: boolean | null
          edited_at?: string | null
          edited_by?: string | null
          edited_content?: Json | null
          error_message?: string | null
          follow_up_reason?: string | null
          follow_up_required?: boolean | null
          generated_at?: string | null
          generated_by?: string | null
          id?: string
          key_points?: Json | null
          next_steps?: Json | null
          participants_sentiment?: Json | null
          shared_with?: string[] | null
          status?: string
          summary?: string | null
          topics_discussed?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_summaries_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      migration_rollbacks: {
        Row: {
          id: number
          reason: string | null
          rolled_back_at: string | null
          rolled_back_by: string | null
          version: string
        }
        Insert: {
          id?: number
          reason?: string | null
          rolled_back_at?: string | null
          rolled_back_by?: string | null
          version: string
        }
        Update: {
          id?: number
          reason?: string | null
          rolled_back_at?: string | null
          rolled_back_by?: string | null
          version?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          categories: Json
          created_at: string
          digest_enabled: boolean
          digest_frequency: string
          email_enabled: boolean
          id: string
          push_enabled: boolean
          quiet_hours_enabled: boolean
          quiet_hours_end: string | null
          quiet_hours_start: string | null
          sound_enabled: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          categories?: Json
          created_at?: string
          digest_enabled?: boolean
          digest_frequency?: string
          email_enabled?: boolean
          id?: string
          push_enabled?: boolean
          quiet_hours_enabled?: boolean
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          sound_enabled?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          categories?: Json
          created_at?: string
          digest_enabled?: boolean
          digest_frequency?: string
          email_enabled?: boolean
          id?: string
          push_enabled?: boolean
          quiet_hours_enabled?: boolean
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          sound_enabled?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          action_label: string | null
          action_url: string | null
          category: string
          created_at: string
          expires_at: string | null
          id: string
          is_archived: boolean
          is_read: boolean
          message: string
          metadata: Json | null
          read_at: string | null
          severity: string
          source_id: string | null
          source_type: string | null
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          action_label?: string | null
          action_url?: string | null
          category?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_archived?: boolean
          is_read?: boolean
          message: string
          metadata?: Json | null
          read_at?: string | null
          severity?: string
          source_id?: string | null
          source_type?: string | null
          title: string
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          action_label?: string | null
          action_url?: string | null
          category?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          is_archived?: boolean
          is_read?: boolean
          message?: string
          metadata?: Json | null
          read_at?: string | null
          severity?: string
          source_id?: string | null
          source_type?: string | null
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      number_porting_requests: {
        Row: {
          account_number: string | null
          authorized_name: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          current_provider: string
          estimated_completion: string | null
          id: string
          notes: string | null
          phone_number: string
          rejection_reason: string | null
          status: string
          submitted_at: string
          updated_at: string
        }
        Insert: {
          account_number?: string | null
          authorized_name: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          current_provider: string
          estimated_completion?: string | null
          id?: string
          notes?: string | null
          phone_number: string
          rejection_reason?: string | null
          status?: string
          submitted_at?: string
          updated_at?: string
        }
        Update: {
          account_number?: string | null
          authorized_name?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          current_provider?: string
          estimated_completion?: string | null
          id?: string
          notes?: string | null
          phone_number?: string
          rejection_reason?: string | null
          status?: string
          submitted_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      objection_library: {
        Row: {
          category: string | null
          created_at: string
          created_by: string | null
          difficulty: string | null
          id: string
          is_active: boolean
          objection_example: string
          objection_type: string
          recommended_response: string
          success_rate: number | null
          talking_points: string[] | null
          times_suggested: number | null
          times_used: number | null
          times_won: number | null
          trigger_keywords: string[]
          updated_at: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          difficulty?: string | null
          id?: string
          is_active?: boolean
          objection_example: string
          objection_type: string
          recommended_response: string
          success_rate?: number | null
          talking_points?: string[] | null
          times_suggested?: number | null
          times_used?: number | null
          times_won?: number | null
          trigger_keywords?: string[]
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          created_by?: string | null
          difficulty?: string | null
          id?: string
          is_active?: boolean
          objection_example?: string
          objection_type?: string
          recommended_response?: string
          success_rate?: number | null
          talking_points?: string[] | null
          times_suggested?: number | null
          times_used?: number | null
          times_won?: number | null
          trigger_keywords?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      optimistic_lock_conflicts: {
        Row: {
          attempted_at: string
          client_version: number | null
          current_version: number | null
          id: string
          record_id: string
          table_name: string
          user_id: string | null
        }
        Insert: {
          attempted_at?: string
          client_version?: number | null
          current_version?: number | null
          id?: string
          record_id: string
          table_name: string
          user_id?: string | null
        }
        Update: {
          attempted_at?: string
          client_version?: number | null
          current_version?: number | null
          id?: string
          record_id?: string
          table_name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      parked_calls: {
        Row: {
          call_session_id: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          expires_at: string
          id: string
          notes: string | null
          orbit_id: string
          parked_at: string
          parked_by: string | null
          parked_by_name: string | null
          retrieved_at: string | null
          retrieved_by: string | null
          retrieved_by_name: string | null
          slot_number: number
          status: string
          updated_at: string
        }
        Insert: {
          call_session_id?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          expires_at: string
          id?: string
          notes?: string | null
          orbit_id: string
          parked_at?: string
          parked_by?: string | null
          parked_by_name?: string | null
          retrieved_at?: string | null
          retrieved_by?: string | null
          retrieved_by_name?: string | null
          slot_number: number
          status?: string
          updated_at?: string
        }
        Update: {
          call_session_id?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          notes?: string | null
          orbit_id?: string
          parked_at?: string
          parked_by?: string | null
          parked_by_name?: string | null
          retrieved_at?: string | null
          retrieved_by?: string | null
          retrieved_by_name?: string | null
          slot_number?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "parked_calls_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "parked_calls_orbit_id_fkey"
            columns: ["orbit_id"]
            isOneToOne: false
            referencedRelation: "call_park_orbits"
            referencedColumns: ["id"]
          },
        ]
      }
      password_reset_requests: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          ip_address: string | null
          rejection_reason: string | null
          requested_at: string
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_email: string | null
          status: string
          user_agent: string | null
          user_email: string
          user_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          ip_address?: string | null
          rejection_reason?: string | null
          requested_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_email?: string | null
          status?: string
          user_agent?: string | null
          user_email: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          ip_address?: string | null
          rejection_reason?: string | null
          requested_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_email?: string | null
          status?: string
          user_agent?: string | null
          user_email?: string
          user_id?: string
        }
        Relationships: []
      }
      performance_metrics: {
        Row: {
          created_at: string
          id: string
          metric_name: string
          metric_value: number
          navigation_type: string | null
          rating: string | null
          url: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          metric_name: string
          metric_value: number
          navigation_type?: string | null
          rating?: string | null
          url?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          metric_name?: string
          metric_value?: number
          navigation_type?: string | null
          rating?: string | null
          url?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      permissions: {
        Row: {
          action: string
          created_at: string | null
          description: string | null
          id: string
          module: string
          name: string
        }
        Insert: {
          action: string
          created_at?: string | null
          description?: string | null
          id?: string
          module: string
          name: string
        }
        Update: {
          action?: string
          created_at?: string | null
          description?: string | null
          id?: string
          module?: string
          name?: string
        }
        Relationships: []
      }
      playlist_items: {
        Row: {
          added_by: string | null
          call_session_id: string
          created_at: string
          display_order: number
          id: string
          notes: string | null
          playlist_id: string
        }
        Insert: {
          added_by?: string | null
          call_session_id: string
          created_at?: string
          display_order?: number
          id?: string
          notes?: string | null
          playlist_id: string
        }
        Update: {
          added_by?: string | null
          call_session_id?: string
          created_at?: string
          display_order?: number
          id?: string
          notes?: string | null
          playlist_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "playlist_items_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playlist_items_playlist_id_fkey"
            columns: ["playlist_id"]
            isOneToOne: false
            referencedRelation: "call_playlists"
            referencedColumns: ["id"]
          },
        ]
      }
      queue_audio_prompts: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          duration_seconds: number
          file_size_bytes: number
          id: string
          is_active: boolean
          kind: string
          mime_type: string
          name: string
          storage_path: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_seconds?: number
          file_size_bytes?: number
          id?: string
          is_active?: boolean
          kind?: string
          mime_type?: string
          name: string
          storage_path: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_seconds?: number
          file_size_bytes?: number
          id?: string
          is_active?: boolean
          kind?: string
          mime_type?: string
          name?: string
          storage_path?: string
          updated_at?: string
        }
        Relationships: []
      }
      queue_items: {
        Row: {
          agent_assigned: string | null
          contact_name: string
          contact_phone: string
          created_at: string
          id: string
          metadata: Json | null
          priority: number | null
          queue_type: string | null
          status: string
          wait_time: number | null
        }
        Insert: {
          agent_assigned?: string | null
          contact_name: string
          contact_phone: string
          created_at?: string
          id?: string
          metadata?: Json | null
          priority?: number | null
          queue_type?: string | null
          status?: string
          wait_time?: number | null
        }
        Update: {
          agent_assigned?: string | null
          contact_name?: string
          contact_phone?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          priority?: number | null
          queue_type?: string | null
          status?: string
          wait_time?: number | null
        }
        Relationships: []
      }
      queue_metrics_settings: {
        Row: {
          abandonment_rate_critical: number
          abandonment_rate_warning: number
          avg_wait_time_critical: number
          avg_wait_time_warning: number
          check_interval_minutes: number
          created_at: string
          enabled: boolean
          id: string
          service_level_critical: number
          service_level_threshold_seconds: number
          service_level_warning: number
          updated_at: string
        }
        Insert: {
          abandonment_rate_critical?: number
          abandonment_rate_warning?: number
          avg_wait_time_critical?: number
          avg_wait_time_warning?: number
          check_interval_minutes?: number
          created_at?: string
          enabled?: boolean
          id?: string
          service_level_critical?: number
          service_level_threshold_seconds?: number
          service_level_warning?: number
          updated_at?: string
        }
        Update: {
          abandonment_rate_critical?: number
          abandonment_rate_warning?: number
          avg_wait_time_critical?: number
          avg_wait_time_warning?: number
          check_interval_minutes?: number
          created_at?: string
          enabled?: boolean
          id?: string
          service_level_critical?: number
          service_level_threshold_seconds?: number
          service_level_warning?: number
          updated_at?: string
        }
        Relationships: []
      }
      queue_skill_requirements: {
        Row: {
          created_at: string
          id: string
          min_proficiency: number
          queue_name: string
          skill_id: string
          weight: number
        }
        Insert: {
          created_at?: string
          id?: string
          min_proficiency?: number
          queue_name: string
          skill_id: string
          weight?: number
        }
        Update: {
          created_at?: string
          id?: string
          min_proficiency?: number
          queue_name?: string
          skill_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "queue_skill_requirements_skill_id_fkey"
            columns: ["skill_id"]
            isOneToOne: false
            referencedRelation: "skills"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limit_alerts: {
        Row: {
          created_at: string | null
          endpoint: string
          id: string
          ip_address: string
          is_resolved: boolean | null
          request_count: number
          resolved_at: string | null
          resolved_by: string | null
          severity: string | null
          threshold: number
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          endpoint: string
          id?: string
          ip_address: string
          is_resolved?: boolean | null
          request_count: number
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string | null
          threshold: number
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          endpoint?: string
          id?: string
          ip_address?: string
          is_resolved?: boolean | null
          request_count?: number
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string | null
          threshold?: number
          user_id?: string | null
        }
        Relationships: []
      }
      rate_limit_logs: {
        Row: {
          block_reason: string | null
          created_at: string | null
          endpoint: string
          id: string
          ip_address: string
          is_blocked: boolean | null
          request_count: number | null
          user_id: string | null
          window_end: string | null
          window_start: string | null
        }
        Insert: {
          block_reason?: string | null
          created_at?: string | null
          endpoint: string
          id?: string
          ip_address: string
          is_blocked?: boolean | null
          request_count?: number | null
          user_id?: string | null
          window_end?: string | null
          window_start?: string | null
        }
        Update: {
          block_reason?: string | null
          created_at?: string | null
          endpoint?: string
          id?: string
          ip_address?: string
          is_blocked?: boolean | null
          request_count?: number | null
          user_id?: string | null
          window_end?: string | null
          window_start?: string | null
        }
        Relationships: []
      }
      rate_limit_settings: {
        Row: {
          block_duration_seconds: number | null
          created_at: string | null
          endpoint_pattern: string
          id: string
          is_enabled: boolean | null
          max_requests: number | null
          updated_at: string | null
          window_seconds: number | null
        }
        Insert: {
          block_duration_seconds?: number | null
          created_at?: string | null
          endpoint_pattern: string
          id?: string
          is_enabled?: boolean | null
          max_requests?: number | null
          updated_at?: string | null
          window_seconds?: number | null
        }
        Update: {
          block_duration_seconds?: number | null
          created_at?: string | null
          endpoint_pattern?: string
          id?: string
          is_enabled?: boolean | null
          max_requests?: number | null
          updated_at?: string | null
          window_seconds?: number | null
        }
        Relationships: []
      }
      redaction_log: {
        Row: {
          call_session_id: string | null
          created_at: string
          error_message: string | null
          id: string
          match_count: number
          pattern_type: string
          recording_path: string | null
          redacted_path: string | null
          segments: Json
          status: string
        }
        Insert: {
          call_session_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          match_count?: number
          pattern_type: string
          recording_path?: string | null
          redacted_path?: string | null
          segments?: Json
          status?: string
        }
        Update: {
          call_session_id?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          match_count?: number
          pattern_type?: string
          recording_path?: string | null
          redacted_path?: string | null
          segments?: Json
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "redaction_log_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      renewals: {
        Row: {
          account_id: string
          closed_at: string | null
          created_at: string
          current_value: number
          due_date: string
          id: string
          loss_reason: string | null
          metadata: Json | null
          notes: string | null
          owner_agent_name: string | null
          probability: number
          proposed_value: number
          renewal_type: string
          status: string
          updated_at: string
        }
        Insert: {
          account_id: string
          closed_at?: string | null
          created_at?: string
          current_value?: number
          due_date: string
          id?: string
          loss_reason?: string | null
          metadata?: Json | null
          notes?: string | null
          owner_agent_name?: string | null
          probability?: number
          proposed_value?: number
          renewal_type?: string
          status?: string
          updated_at?: string
        }
        Update: {
          account_id?: string
          closed_at?: string | null
          created_at?: string
          current_value?: number
          due_date?: string
          id?: string
          loss_reason?: string | null
          metadata?: Json | null
          notes?: string | null
          owner_agent_name?: string | null
          probability?: number
          proposed_value?: number
          renewal_type?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "renewals_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      ring_group_members: {
        Row: {
          agent_id: string
          created_at: string
          delay_seconds: number
          group_id: string
          id: string
          is_enabled: boolean
          ring_order: number
          updated_at: string
        }
        Insert: {
          agent_id: string
          created_at?: string
          delay_seconds?: number
          group_id: string
          id?: string
          is_enabled?: boolean
          ring_order?: number
          updated_at?: string
        }
        Update: {
          agent_id?: string
          created_at?: string
          delay_seconds?: number
          group_id?: string
          id?: string
          is_enabled?: boolean
          ring_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ring_group_members_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ring_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "ring_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      ring_groups: {
        Row: {
          created_at: string
          description: string | null
          extension: string | null
          forward_target: string | null
          id: string
          is_active: boolean
          name: string
          no_answer_action: string
          ring_timeout_seconds: number
          skip_busy_agents: boolean
          step_timeout_seconds: number
          strategy: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          extension?: string | null
          forward_target?: string | null
          id?: string
          is_active?: boolean
          name: string
          no_answer_action?: string
          ring_timeout_seconds?: number
          skip_busy_agents?: boolean
          step_timeout_seconds?: number
          strategy?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          extension?: string | null
          forward_target?: string | null
          id?: string
          is_active?: boolean
          name?: string
          no_answer_action?: string
          ring_timeout_seconds?: number
          skip_busy_agents?: boolean
          step_timeout_seconds?: number
          strategy?: string
          updated_at?: string
        }
        Relationships: []
      }
      rls_audit_logs: {
        Row: {
          client_ip: string | null
          created_at: string | null
          details: Json | null
          id: string
          operation: string
          table_name: string
          user_id: string | null
        }
        Insert: {
          client_ip?: string | null
          created_at?: string | null
          details?: Json | null
          id?: string
          operation: string
          table_name: string
          user_id?: string | null
        }
        Update: {
          client_ip?: string | null
          created_at?: string | null
          details?: Json | null
          id?: string
          operation?: string
          table_name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          created_at: string | null
          id: string
          permission_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Insert: {
          created_at?: string | null
          id?: string
          permission_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          created_at?: string | null
          id?: string
          permission_id?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
        ]
      }
      routing_rules: {
        Row: {
          actions: Json
          channel: string | null
          conditions: Json
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean | null
          last_matched_at: string | null
          match_count: number | null
          name: string
          priority: number
          updated_at: string
        }
        Insert: {
          actions?: Json
          channel?: string | null
          conditions?: Json
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          last_matched_at?: string | null
          match_count?: number | null
          name: string
          priority?: number
          updated_at?: string
        }
        Update: {
          actions?: Json
          channel?: string | null
          conditions?: Json
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          last_matched_at?: string | null
          match_count?: number | null
          name?: string
          priority?: number
          updated_at?: string
        }
        Relationships: []
      }
      saved_filters: {
        Row: {
          created_at: string
          entity_type: string
          filters: Json
          id: string
          is_default: boolean
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          entity_type: string
          filters?: Json
          id?: string
          is_default?: boolean
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          entity_type?: string
          filters?: Json
          id?: string
          is_default?: boolean
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      scheduled_callbacks: {
        Row: {
          assigned_agent: string | null
          caller_name: string
          caller_phone: string
          completed_at: string | null
          contact_id: string | null
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          priority: string
          scheduled_at: string
          status: string
          updated_at: string
        }
        Insert: {
          assigned_agent?: string | null
          caller_name: string
          caller_phone: string
          completed_at?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          priority?: string
          scheduled_at: string
          status?: string
          updated_at?: string
        }
        Update: {
          assigned_agent?: string | null
          caller_name?: string
          caller_phone?: string
          completed_at?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          priority?: string
          scheduled_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_callbacks_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      schema_migrations: {
        Row: {
          applied_at: string | null
          applied_by: string | null
          checksum: string | null
          execution_time_ms: number | null
          name: string
          success: boolean | null
          version: string
        }
        Insert: {
          applied_at?: string | null
          applied_by?: string | null
          checksum?: string | null
          execution_time_ms?: number | null
          name: string
          success?: boolean | null
          version: string
        }
        Update: {
          applied_at?: string | null
          applied_by?: string | null
          checksum?: string | null
          execution_time_ms?: number | null
          name?: string
          success?: boolean | null
          version?: string
        }
        Relationships: []
      }
      scorecard_criteria: {
        Row: {
          created_at: string
          description: string | null
          display_order: number
          id: string
          label: string
          max_score: number
          template_id: string
          weight: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          label: string
          max_score?: number
          template_id: string
          weight?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          display_order?: number
          id?: string
          label?: string
          max_score?: number
          template_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "scorecard_criteria_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "scorecard_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      scorecard_responses: {
        Row: {
          comment: string | null
          created_at: string
          criterion_id: string
          id: string
          score: number
          scorecard_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          criterion_id: string
          id?: string
          score: number
          scorecard_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          criterion_id?: string
          id?: string
          score?: number
          scorecard_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scorecard_responses_criterion_id_fkey"
            columns: ["criterion_id"]
            isOneToOne: false
            referencedRelation: "scorecard_criteria"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scorecard_responses_scorecard_id_fkey"
            columns: ["scorecard_id"]
            isOneToOne: false
            referencedRelation: "call_scorecards"
            referencedColumns: ["id"]
          },
        ]
      }
      scorecard_templates: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      security_alerts: {
        Row: {
          alert_type: string
          created_at: string
          description: string
          id: string
          is_resolved: boolean
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          source_user_email: string | null
          source_user_id: string | null
          title: string
          trigger_data: Json | null
        }
        Insert: {
          alert_type: string
          created_at?: string
          description: string
          id?: string
          is_resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          source_user_email?: string | null
          source_user_id?: string | null
          title: string
          trigger_data?: Json | null
        }
        Update: {
          alert_type?: string
          created_at?: string
          description?: string
          id?: string
          is_resolved?: boolean
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          source_user_email?: string | null
          source_user_id?: string | null
          title?: string
          trigger_data?: Json | null
        }
        Relationships: []
      }
      shift_swap_suggestions: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          from_agent_id: string
          from_shift_id: string | null
          id: string
          metadata: Json | null
          reason: string
          score: number
          status: string
          to_agent_id: string
          to_shift_id: string | null
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          from_agent_id: string
          from_shift_id?: string | null
          id?: string
          metadata?: Json | null
          reason: string
          score: number
          status?: string
          to_agent_id: string
          to_shift_id?: string | null
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          from_agent_id?: string
          from_shift_id?: string | null
          id?: string
          metadata?: Json | null
          reason?: string
          score?: number
          status?: string
          to_agent_id?: string
          to_shift_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shift_swap_suggestions_from_agent_id_fkey"
            columns: ["from_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_swap_suggestions_from_shift_id_fkey"
            columns: ["from_shift_id"]
            isOneToOne: false
            referencedRelation: "agent_shifts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_swap_suggestions_to_agent_id_fkey"
            columns: ["to_agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shift_swap_suggestions_to_shift_id_fkey"
            columns: ["to_shift_id"]
            isOneToOne: false
            referencedRelation: "agent_shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      shift_templates: {
        Row: {
          break_minutes: number
          color: string | null
          created_at: string
          created_by: string | null
          days_of_week: number[]
          end_time: string
          id: string
          is_active: boolean
          name: string
          start_time: string
          updated_at: string
        }
        Insert: {
          break_minutes?: number
          color?: string | null
          created_at?: string
          created_by?: string | null
          days_of_week?: number[]
          end_time: string
          id?: string
          is_active?: boolean
          name: string
          start_time: string
          updated_at?: string
        }
        Update: {
          break_minutes?: number
          color?: string | null
          created_at?: string
          created_by?: string | null
          days_of_week?: number[]
          end_time?: string
          id?: string
          is_active?: boolean
          name?: string
          start_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      skills: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      sla_policies: {
        Row: {
          applies_to_tags: string[] | null
          business_hours_only: boolean | null
          channel: string | null
          created_at: string
          description: string | null
          first_response_minutes: number
          id: string
          is_active: boolean | null
          name: string
          priority: string | null
          resolution_minutes: number
          updated_at: string
        }
        Insert: {
          applies_to_tags?: string[] | null
          business_hours_only?: boolean | null
          channel?: string | null
          created_at?: string
          description?: string | null
          first_response_minutes?: number
          id?: string
          is_active?: boolean | null
          name: string
          priority?: string | null
          resolution_minutes?: number
          updated_at?: string
        }
        Update: {
          applies_to_tags?: string[] | null
          business_hours_only?: boolean | null
          channel?: string | null
          created_at?: string
          description?: string | null
          first_response_minutes?: number
          id?: string
          is_active?: boolean | null
          name?: string
          priority?: string | null
          resolution_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      success_plan_milestones: {
        Row: {
          assigned_to: string | null
          completed_at: string | null
          created_at: string
          description: string | null
          display_order: number
          due_date: string | null
          id: string
          metadata: Json | null
          status: string
          success_plan_id: string
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          due_date?: string | null
          id?: string
          metadata?: Json | null
          status?: string
          success_plan_id: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          completed_at?: string | null
          created_at?: string
          description?: string | null
          display_order?: number
          due_date?: string | null
          id?: string
          metadata?: Json | null
          status?: string
          success_plan_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "success_plan_milestones_success_plan_id_fkey"
            columns: ["success_plan_id"]
            isOneToOne: false
            referencedRelation: "success_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      success_plans: {
        Row: {
          account_id: string
          business_outcome: string | null
          completed_at: string | null
          created_at: string
          id: string
          metadata: Json | null
          objective: string
          owner_agent_name: string | null
          progress_percent: number | null
          stakeholders: Json | null
          start_date: string
          status: string
          target_date: string
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          account_id: string
          business_outcome?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          objective: string
          owner_agent_name?: string | null
          progress_percent?: number | null
          stakeholders?: Json | null
          start_date?: string
          status?: string
          target_date: string
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          account_id?: string
          business_outcome?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          objective?: string
          owner_agent_name?: string | null
          progress_percent?: number | null
          stakeholders?: Json | null
          start_date?: string
          status?: string
          target_date?: string
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "success_plans_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_responses: {
        Row: {
          account_id: string | null
          answers: Json
          call_session_id: string | null
          category: string | null
          channel: string | null
          contact_id: string | null
          created_at: string
          free_text_feedback: string | null
          id: string
          respondent_email: string | null
          respondent_phone: string | null
          score: number | null
          submitted_at: string
          survey_id: string
        }
        Insert: {
          account_id?: string | null
          answers?: Json
          call_session_id?: string | null
          category?: string | null
          channel?: string | null
          contact_id?: string | null
          created_at?: string
          free_text_feedback?: string | null
          id?: string
          respondent_email?: string | null
          respondent_phone?: string | null
          score?: number | null
          submitted_at?: string
          survey_id: string
        }
        Update: {
          account_id?: string | null
          answers?: Json
          call_session_id?: string | null
          category?: string | null
          channel?: string | null
          contact_id?: string | null
          created_at?: string
          free_text_feedback?: string | null
          id?: string
          respondent_email?: string | null
          respondent_phone?: string | null
          score?: number | null
          submitted_at?: string
          survey_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_responses_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: false
            referencedRelation: "accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_responses_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_responses_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      surveys: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          name: string
          questions: Json
          survey_type: string
          trigger_event: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          questions?: Json
          survey_type?: string
          trigger_event?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          questions?: Json
          survey_type?: string
          trigger_event?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          created_at: string | null
          description: string | null
          key: string
          updated_at: string | null
          value: Json
        }
        Insert: {
          created_at?: string | null
          description?: string | null
          key: string
          updated_at?: string | null
          value: Json
        }
        Update: {
          created_at?: string | null
          description?: string | null
          key?: string
          updated_at?: string | null
          value?: Json
        }
        Relationships: []
      }
      time_off_requests: {
        Row: {
          agent_name: string
          created_at: string
          end_date: string
          id: string
          reason: string | null
          request_type: string
          requested_by: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_notes: string | null
          start_date: string
          status: string
          updated_at: string
        }
        Insert: {
          agent_name: string
          created_at?: string
          end_date: string
          id?: string
          reason?: string | null
          request_type?: string
          requested_by?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          start_date: string
          status?: string
          updated_at?: string
        }
        Update: {
          agent_name?: string
          created_at?: string
          end_date?: string
          id?: string
          reason?: string | null
          request_type?: string
          requested_by?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          start_date?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      toll_free_numbers: {
        Row: {
          assigned_to: string | null
          call_flow_id: string | null
          created_at: string
          friendly_name: string | null
          id: string
          monthly_cost: number | null
          number: string
          provisioned_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          call_flow_id?: string | null
          created_at?: string
          friendly_name?: string | null
          id?: string
          monthly_cost?: number | null
          number: string
          provisioned_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          call_flow_id?: string | null
          created_at?: string
          friendly_name?: string | null
          id?: string
          monthly_cost?: number | null
          number?: string
          provisioned_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "toll_free_numbers_call_flow_id_fkey"
            columns: ["call_flow_id"]
            isOneToOne: false
            referencedRelation: "call_flows"
            referencedColumns: ["id"]
          },
        ]
      }
      topic_detections: {
        Row: {
          call_session_id: string | null
          confidence: number
          created_at: string
          first_detected_at: string
          id: string
          last_detected_at: string
          occurrence_count: number
          topic: string
        }
        Insert: {
          call_session_id?: string | null
          confidence?: number
          created_at?: string
          first_detected_at?: string
          id?: string
          last_detected_at?: string
          occurrence_count?: number
          topic: string
        }
        Update: {
          call_session_id?: string | null
          confidence?: number
          created_at?: string
          first_detected_at?: string
          id?: string
          last_detected_at?: string
          occurrence_count?: number
          topic?: string
        }
        Relationships: [
          {
            foreignKeyName: "topic_detections_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      topic_trends: {
        Row: {
          avg_sentiment: number | null
          calls_affected: number
          created_at: string
          id: string
          period_end: string
          period_start: string
          topic: string
          total_occurrences: number
          trend_direction: string | null
        }
        Insert: {
          avg_sentiment?: number | null
          calls_affected?: number
          created_at?: string
          id?: string
          period_end: string
          period_start: string
          topic: string
          total_occurrences?: number
          trend_direction?: string | null
        }
        Update: {
          avg_sentiment?: number | null
          calls_affected?: number
          created_at?: string
          id?: string
          period_end?: string
          period_start?: string
          topic?: string
          total_occurrences?: number
          trend_direction?: string | null
        }
        Relationships: []
      }
      tracker_matches: {
        Row: {
          agent_name: string | null
          call_session_id: string
          created_at: string
          id: string
          matched_keyword: string | null
          quote: string | null
          timestamp_seconds: number | null
          tracker_id: string
        }
        Insert: {
          agent_name?: string | null
          call_session_id: string
          created_at?: string
          id?: string
          matched_keyword?: string | null
          quote?: string | null
          timestamp_seconds?: number | null
          tracker_id: string
        }
        Update: {
          agent_name?: string | null
          call_session_id?: string
          created_at?: string
          id?: string
          matched_keyword?: string | null
          quote?: string | null
          timestamp_seconds?: number | null
          tracker_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tracker_matches_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tracker_matches_tracker_id_fkey"
            columns: ["tracker_id"]
            isOneToOne: false
            referencedRelation: "trackers"
            referencedColumns: ["id"]
          },
        ]
      }
      trackers: {
        Row: {
          category: string
          color: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          keywords: string[]
          match_type: string
          name: string
          updated_at: string
        }
        Insert: {
          category?: string
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          keywords?: string[]
          match_type?: string
          name: string
          updated_at?: string
        }
        Update: {
          category?: string
          color?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          keywords?: string[]
          match_type?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_allowed_ips: {
        Row: {
          created_at: string
          description: string | null
          id: string
          ip_address: string
          is_cidr: boolean
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          ip_address: string
          is_cidr?: boolean
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          ip_address?: string
          is_cidr?: boolean
          user_id?: string
        }
        Relationships: []
      }
      user_ip_restrictions: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          audio_auto_gain_control: boolean
          audio_echo_cancellation: boolean
          audio_noise_suppression: boolean
          beta_program: boolean
          created_at: string | null
          dashboard_layout: Json | null
          id: string
          notify_incoming_calls: boolean
          notify_missed_calls: boolean
          notify_sound: boolean
          notify_voicemail: boolean
          updated_at: string | null
          user_id: string
        }
        Insert: {
          audio_auto_gain_control?: boolean
          audio_echo_cancellation?: boolean
          audio_noise_suppression?: boolean
          beta_program?: boolean
          created_at?: string | null
          dashboard_layout?: Json | null
          id?: string
          notify_incoming_calls?: boolean
          notify_missed_calls?: boolean
          notify_sound?: boolean
          notify_voicemail?: boolean
          updated_at?: string | null
          user_id: string
        }
        Update: {
          audio_auto_gain_control?: boolean
          audio_echo_cancellation?: boolean
          audio_noise_suppression?: boolean
          beta_program?: boolean
          created_at?: string | null
          dashboard_layout?: Json | null
          id?: string
          notify_incoming_calls?: boolean
          notify_missed_calls?: boolean
          notify_sound?: boolean
          notify_voicemail?: boolean
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_mfa_settings: {
        Row: {
          backup_codes: string[] | null
          created_at: string | null
          id: string
          last_verified_at: string | null
          mfa_enabled: boolean | null
          mfa_method: string | null
          recovery_email: string | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          backup_codes?: string[] | null
          created_at?: string | null
          id?: string
          last_verified_at?: string | null
          mfa_enabled?: boolean | null
          mfa_method?: string | null
          recovery_email?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          backup_codes?: string[] | null
          created_at?: string | null
          id?: string
          last_verified_at?: string | null
          mfa_enabled?: boolean | null
          mfa_method?: string | null
          recovery_email?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_passkeys: {
        Row: {
          backed_up: boolean | null
          counter: number
          created_at: string
          credential_id: string
          device_type: string | null
          friendly_name: string | null
          id: string
          last_used_at: string | null
          public_key: string
          transports: string[] | null
          user_id: string
        }
        Insert: {
          backed_up?: boolean | null
          counter?: number
          created_at?: string
          credential_id: string
          device_type?: string | null
          friendly_name?: string | null
          id?: string
          last_used_at?: string | null
          public_key: string
          transports?: string[] | null
          user_id: string
        }
        Update: {
          backed_up?: boolean | null
          counter?: number
          created_at?: string
          credential_id?: string
          device_type?: string | null
          friendly_name?: string | null
          id?: string
          last_used_at?: string | null
          public_key?: string
          transports?: string[] | null
          user_id?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          agent_id: string | null
          colaborador_origem_id: string | null
          created_at: string
          dialer_filter_updated_at: string | null
          dialer_filter_updated_by_device: string | null
          dialer_tag_filter: string | null
          email: string
          full_name: string | null
          id: string
          preferred_device_label: string | null
          preferred_device_label_updated_at: string | null
          ringtone_preset: string | null
          ringtone_updated_at: string | null
          ringtone_updated_by_device: string | null
          ringtone_volume: number | null
          role: string
          updated_at: string
          voice_command_history: Json | null
          voice_prefs_updated_at: string | null
          voice_tts_enabled: boolean | null
          voice_tts_rate: number | null
          voice_tts_voice: string | null
        }
        Insert: {
          agent_id?: string | null
          colaborador_origem_id?: string | null
          created_at?: string
          dialer_filter_updated_at?: string | null
          dialer_filter_updated_by_device?: string | null
          dialer_tag_filter?: string | null
          email: string
          full_name?: string | null
          id: string
          preferred_device_label?: string | null
          preferred_device_label_updated_at?: string | null
          ringtone_preset?: string | null
          ringtone_updated_at?: string | null
          ringtone_updated_by_device?: string | null
          ringtone_volume?: number | null
          role?: string
          updated_at?: string
          voice_command_history?: Json | null
          voice_prefs_updated_at?: string | null
          voice_tts_enabled?: boolean | null
          voice_tts_rate?: number | null
          voice_tts_voice?: string | null
        }
        Update: {
          agent_id?: string | null
          colaborador_origem_id?: string | null
          created_at?: string
          dialer_filter_updated_at?: string | null
          dialer_filter_updated_by_device?: string | null
          dialer_tag_filter?: string | null
          email?: string
          full_name?: string | null
          id?: string
          preferred_device_label?: string | null
          preferred_device_label_updated_at?: string | null
          ringtone_preset?: string | null
          ringtone_updated_at?: string | null
          ringtone_updated_by_device?: string | null
          ringtone_volume?: number | null
          role?: string
          updated_at?: string
          voice_command_history?: Json | null
          voice_prefs_updated_at?: string | null
          voice_tts_enabled?: boolean | null
          voice_tts_rate?: number | null
          voice_tts_voice?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_profiles_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string | null
          expires_at: string | null
          granted_at: string | null
          granted_by: string | null
          id: string
          is_active: boolean | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          expires_at?: string | null
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          is_active?: boolean | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          expires_at?: string | null
          granted_at?: string | null
          granted_by?: string | null
          id?: string
          is_active?: boolean | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      video_conferences: {
        Row: {
          created_at: string
          duration_seconds: number | null
          ended_at: string | null
          host_name: string | null
          id: string
          max_participants: number
          meeting_url: string | null
          participants: Json
          recording_path: string | null
          scheduled_at: string | null
          started_at: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          host_name?: string | null
          id?: string
          max_participants?: number
          meeting_url?: string | null
          participants?: Json
          recording_path?: string | null
          scheduled_at?: string | null
          started_at?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          host_name?: string | null
          id?: string
          max_participants?: number
          meeting_url?: string | null
          participants?: Json
          recording_path?: string | null
          scheduled_at?: string | null
          started_at?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      virtual_fax: {
        Row: {
          created_at: string
          created_by: string | null
          direction: string
          error_message: string | null
          file_path: string | null
          from_number: string | null
          id: string
          ocr_completed_at: string | null
          ocr_confidence: number | null
          ocr_search_vector: unknown
          ocr_text: string | null
          page_count: number
          received_at: string | null
          sent_at: string | null
          status: string
          subject: string | null
          to_number: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          direction?: string
          error_message?: string | null
          file_path?: string | null
          from_number?: string | null
          id?: string
          ocr_completed_at?: string | null
          ocr_confidence?: number | null
          ocr_search_vector?: unknown
          ocr_text?: string | null
          page_count?: number
          received_at?: string | null
          sent_at?: string | null
          status?: string
          subject?: string | null
          to_number: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          direction?: string
          error_message?: string | null
          file_path?: string | null
          from_number?: string | null
          id?: string
          ocr_completed_at?: string | null
          ocr_confidence?: number | null
          ocr_search_vector?: unknown
          ocr_text?: string | null
          page_count?: number
          received_at?: string | null
          sent_at?: string | null
          status?: string
          subject?: string | null
          to_number?: string
        }
        Relationships: []
      }
      voice_prints: {
        Row: {
          confidence_baseline: number
          created_at: string
          embedding: Json
          enrolled_at: string
          feature_summary: Json | null
          id: string
          is_active: boolean
          label: string
          last_verified_at: string | null
          sample_count: number
          updated_at: string
          user_id: string
        }
        Insert: {
          confidence_baseline?: number
          created_at?: string
          embedding: Json
          enrolled_at?: string
          feature_summary?: Json | null
          id?: string
          is_active?: boolean
          label?: string
          last_verified_at?: string | null
          sample_count?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          confidence_baseline?: number
          created_at?: string
          embedding?: Json
          enrolled_at?: string
          feature_summary?: Json | null
          id?: string
          is_active?: boolean
          label?: string
          last_verified_at?: string | null
          sample_count?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      voicemail_messages: {
        Row: {
          agent_name: string | null
          audio_file_path: string | null
          caller_name: string | null
          caller_phone: string
          created_at: string
          duration_seconds: number | null
          id: string
          is_read: boolean
          is_urgent: boolean
          read_at: string | null
          transcription: string | null
        }
        Insert: {
          agent_name?: string | null
          audio_file_path?: string | null
          caller_name?: string | null
          caller_phone: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          is_read?: boolean
          is_urgent?: boolean
          read_at?: string | null
          transcription?: string | null
        }
        Update: {
          agent_name?: string | null
          audio_file_path?: string | null
          caller_name?: string | null
          caller_phone?: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          is_read?: boolean
          is_urgent?: boolean
          read_at?: string | null
          transcription?: string | null
        }
        Relationships: []
      }
      voip_monitoring_settings: {
        Row: {
          check_interval_seconds: number
          created_at: string
          id: string
          latency_threshold_ms: number
          occupancy_threshold_percent: number
          updated_at: string
        }
        Insert: {
          check_interval_seconds?: number
          created_at?: string
          id?: string
          latency_threshold_ms?: number
          occupancy_threshold_percent?: number
          updated_at?: string
        }
        Update: {
          check_interval_seconds?: number
          created_at?: string
          id?: string
          latency_threshold_ms?: number
          occupancy_threshold_percent?: number
          updated_at?: string
        }
        Relationships: []
      }
      voip_quality_alerts: {
        Row: {
          acknowledged_at: string | null
          alert_type: string
          call_session_id: string | null
          created_at: string
          id: string
          jitter_ms: number | null
          mos_at_alert: number | null
          remediation_action: string | null
          rtt_ms: number | null
          slope: number | null
          user_id: string
        }
        Insert: {
          acknowledged_at?: string | null
          alert_type: string
          call_session_id?: string | null
          created_at?: string
          id?: string
          jitter_ms?: number | null
          mos_at_alert?: number | null
          remediation_action?: string | null
          rtt_ms?: number | null
          slope?: number | null
          user_id: string
        }
        Update: {
          acknowledged_at?: string | null
          alert_type?: string
          call_session_id?: string | null
          created_at?: string
          id?: string
          jitter_ms?: number | null
          mos_at_alert?: number | null
          remediation_action?: string | null
          rtt_ms?: number | null
          slope?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voip_quality_alerts_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      voip_recommendation_actions: {
        Row: {
          action_payload: Json | null
          action_type: string
          applied_at: string
          category: string
          id: string
          notes: string | null
          outcome: 'applied' | 'auto_applied' | 'dismissed' | 'snoozed' | 'suggested'
          recommendation_id: string
          severity: string
          user_id: string
        }
        Insert: {
          action_payload?: Json | null
          action_type: string
          applied_at?: string
          category: string
          id?: string
          notes?: string | null
          outcome: 'applied' | 'auto_applied' | 'dismissed' | 'snoozed' | 'suggested'
          recommendation_id: string
          severity: string
          user_id: string
        }
        Update: {
          action_payload?: Json | null
          action_type?: string
          applied_at?: string
          category?: string
          id?: string
          notes?: string | null
          outcome?: string
          recommendation_id?: string
          severity?: string
          user_id?: string
        }
        Relationships: []
      }
      voip_trunk_health_checks: {
        Row: {
          checked_at: string
          created_at: string
          error_message: string | null
          id: string
          latency_ms: number | null
          reachable: boolean
          trunk_id: string
        }
        Insert: {
          checked_at?: string
          created_at?: string
          error_message?: string | null
          id?: string
          latency_ms?: number | null
          reachable: boolean
          trunk_id: string
        }
        Update: {
          checked_at?: string
          created_at?: string
          error_message?: string | null
          id?: string
          latency_ms?: number | null
          reachable?: boolean
          trunk_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "voip_trunk_health_checks_trunk_id_fkey"
            columns: ["trunk_id"]
            isOneToOne: false
            referencedRelation: "voip_trunks"
            referencedColumns: ["id"]
          },
        ]
      }
      voip_trunk_usage_metrics: {
        Row: {
          agent_id: string | null
          call_session_id: string | null
          created_at: string
          duration_seconds: number | null
          ended_at: string | null
          failover_reason: string | null
          id: string
          original_trunk_id: string | null
          started_at: string
          trunk_id: string
          was_failover: boolean
        }
        Insert: {
          agent_id?: string | null
          call_session_id?: string | null
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          failover_reason?: string | null
          id?: string
          original_trunk_id?: string | null
          started_at?: string
          trunk_id: string
          was_failover?: boolean
        }
        Update: {
          agent_id?: string | null
          call_session_id?: string | null
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          failover_reason?: string | null
          id?: string
          original_trunk_id?: string | null
          started_at?: string
          trunk_id?: string
          was_failover?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "voip_trunk_usage_metrics_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voip_trunk_usage_metrics_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voip_trunk_usage_metrics_original_trunk_id_fkey"
            columns: ["original_trunk_id"]
            isOneToOne: false
            referencedRelation: "voip_trunks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "voip_trunk_usage_metrics_trunk_id_fkey"
            columns: ["trunk_id"]
            isOneToOne: false
            referencedRelation: "voip_trunks"
            referencedColumns: ["id"]
          },
        ]
      }
      voip_trunks: {
        Row: {
          cost_per_minute_cents: number
          created_at: string
          created_by: string | null
          failover_count: number | null
          failover_reason: string | null
          id: string
          is_active: boolean
          last_failover_at: string | null
          last_health_checked_at: string | null
          last_health_latency_ms: number | null
          last_health_status: string | null
          max_channels: number
          name: string
          notes: string | null
          priority: number
          provider: Database["public"]["Enums"]["voip_provider"]
          sip_realm: string | null
          sip_server: string
          sip_username: string
          transport: string
          updated_at: string
          version: number
        }
        Insert: {
          cost_per_minute_cents?: number
          created_at?: string
          created_by?: string | null
          failover_count?: number | null
          failover_reason?: string | null
          id?: string
          is_active?: boolean
          last_failover_at?: string | null
          last_health_checked_at?: string | null
          last_health_latency_ms?: number | null
          last_health_status?: string | null
          max_channels?: number
          name: string
          notes?: string | null
          priority?: number
          provider?: Database["public"]["Enums"]["voip_provider"]
          sip_realm?: string | null
          sip_server: string
          sip_username: string
          transport?: string
          updated_at?: string
          version?: number
        }
        Update: {
          cost_per_minute_cents?: number
          created_at?: string
          created_by?: string | null
          failover_count?: number | null
          failover_reason?: string | null
          id?: string
          is_active?: boolean
          last_failover_at?: string | null
          last_health_checked_at?: string | null
          last_health_latency_ms?: number | null
          last_health_status?: string | null
          max_channels?: number
          name?: string
          notes?: string | null
          priority?: number
          provider?: Database["public"]["Enums"]["voip_provider"]
          sip_realm?: string | null
          sip_server?: string
          sip_username?: string
          transport?: string
          updated_at?: string
          version?: number
        }
        Relationships: []
      }
      webauthn_challenges: {
        Row: {
          challenge: string
          created_at: string
          expires_at: string
          id: string
          type: string
          user_id: string
        }
        Insert: {
          challenge: string
          created_at?: string
          expires_at: string
          id?: string
          type: string
          user_id: string
        }
        Update: {
          challenge?: string
          created_at?: string
          expires_at?: string
          id?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      webhook_flush_metrics: {
        Row: {
          created_at: string
          duration_ms: number
          endpoint_hash: string | null
          failed: number
          id: string
          oldest_age_ms: number
          pending_before: number
          remaining: number
          sent: number
          user_id: string | null
        }
        Insert: {
          created_at?: string
          duration_ms?: number
          endpoint_hash?: string | null
          failed?: number
          id?: string
          oldest_age_ms?: number
          pending_before?: number
          remaining?: number
          sent?: number
          user_id?: string | null
        }
        Update: {
          created_at?: string
          duration_ms?: number
          endpoint_hash?: string | null
          failed?: number
          id?: string
          oldest_age_ms?: number
          pending_before?: number
          remaining?: number
          sent?: number
          user_id?: string | null
        }
        Relationships: []
      }
      webhook_secrets: {
        Row: {
          created_at: string | null
          id: string
          provider: string
          secret_key: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          provider: string
          secret_key: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          provider?: string
          secret_key?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      whisper_messages: {
        Row: {
          agent_name: string
          call_session_id: string
          created_at: string
          id: string
          is_read: boolean
          message: string
          supervisor_name: string
        }
        Insert: {
          agent_name: string
          call_session_id: string
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          supervisor_name: string
        }
        Update: {
          agent_name?: string
          call_session_id?: string
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          supervisor_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "whisper_messages_call_session_id_fkey"
            columns: ["call_session_id"]
            isOneToOne: false
            referencedRelation: "call_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_status_history: {
        Row: {
          agent_id: string | null
          agent_name: string
          changed_at: string
          id: string
          source: string
          status: string
        }
        Insert: {
          agent_id?: string | null
          agent_name: string
          changed_at?: string
          id?: string
          source?: string
          status: string
        }
        Update: {
          agent_id?: string | null
          agent_name?: string
          changed_at?: string
          id?: string
          source?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_status_history_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "agents"
            referencedColumns: ["id"]
          },
        ]
      }
      retencao_execucoes: {
        Row: {
          apagadas: number
          classe: string
          executado_em: string
          id: number
        }
        Insert: {
          apagadas: number
          classe: string
          executado_em?: string
          id?: number
        }
        Update: {
          apagadas?: number
          classe?: string
          executado_em?: string
          id?: number
        }
        Relationships: []
      }
      webhook_inbox: {
        Row: {
          attempts: number
          created_at: string
          event_id: string
          event_type: string
          id: string
          last_error: string | null
          payload: Json
          processed_at: string | null
          provider: string
          received_at: string
          status: string
          updated_at: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          event_id: string
          event_type: string
          id?: string
          last_error?: string | null
          payload: Json
          processed_at?: string | null
          provider: string
          received_at?: string
          status?: string
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          event_id?: string
          event_type?: string
          id?: string
          last_error?: string | null
          payload?: Json
          processed_at?: string | null
          provider?: string
          received_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      gravacoes_lista: {
        Row: {
          atendente_nome: string | null
          audio_arquivado: boolean | null
          cliente_nome: string | null
          direcao: string | null
          duracao_segundos: number | null
          gravacao_id: string | null
          id: string | null
          iniciada_em: string | null
          ligacao_id: string | null
          origem: string | null
          status: string | null
          telefone: string | null
          tem_audio: boolean | null
        }
        Relationships: []
      }
      financial_impact_daily: {
        Row: {
          day: string | null
          deals_won: number | null
          estimated_cost_cents: number | null
          profit_cents: number | null
          revenue_cents: number | null
          total_calls: number | null
          total_seconds: number | null
        }
        Relationships: []
      }
      index_usage: {
        Row: {
          index_scans: number | null
          index_size: string | null
          indexname: unknown
          schemaname: unknown
          tablename: unknown
          tuples_fetched: number | null
          tuples_read: number | null
        }
        Relationships: []
      }
      migration_status: {
        Row: {
          applied_at: string | null
          applied_by: string | null
          execution_time_ms: number | null
          name: string | null
          status: string | null
          success: boolean | null
          version: string | null
        }
        Relationships: []
      }
      unused_indexes: {
        Row: {
          idx_scan: number | null
          index_size: string | null
          indexname: unknown
          schemaname: unknown
          tablename: unknown
        }
        Relationships: []
      }
    }
    Functions: {
      dp_ler_colaboradores: {
        Args: never
        Returns: {
          cargo: string
          cargo_cbo: string | null
          cargo_nivel: string | null
          data_admissao: string | null
          data_desligamento: string | null
          departamento: string | null
          email: string | null
          matricula: string | null
          nome: string
          nome_social: string | null
          origem_atualizado_em: string | null
          origem_id: string
          status: string
        }[]
      }
      rh_espelho_registrar_sync: {
        Args: { p_origem_max?: string | null; p_total?: number | null; p_erro?: string | null }
        Returns: undefined
      }
      contact_insights_metrics: {
        Args: { p_days?: number }
        Returns: Json
      }
      status_trunk_daily: {
        Args: { p_days?: number }
        Returns: { dia: string; ok: number; total: number }[]
      }
      status_webhook_daily: {
        Args: { p_days?: number }
        Returns: { dia: string; ok: number; total: number }[]
      }
      add_to_dnc: {
        Args: {
          p_expires_at?: string
          p_notes?: string
          p_phone: string
          p_reason?: string
          p_source?: string
        }
        Returns: string
      }
      apply_migration: {
        Args: { p_checksum: string; p_name: string; p_version: string }
        Returns: boolean
      }
      apply_predictive_pacing: { Args: never; Returns: Json }
      calculate_predictive_pace: {
        Args: { p_campaign_id: string }
        Returns: Json
      }
      can_access_agent_data: {
        Args: { target_agent_name: string }
        Returns: boolean
      }
      check_all_tables_rls_status: {
        Args: never
        Returns: {
          rls_enabled: boolean
          table_name: string
        }[]
      }
      check_calling_hours: { Args: { p_region_code?: string }; Returns: Json }
      check_dnc: { Args: { p_phone: string }; Returns: boolean }
      check_idle_indexes: {
        Args: never
        Returns: {
          index_size_bytes: number
          index_size_pretty: string
          indexrelname: string
          relname: string
          schemaname: string
        }[]
      }
      get_index_usage: {
        Args: { p_limit?: number }
        Returns: {
          schemaname: string
          tablename: string
          indexname: string
          index_scans: number
          tuples_read: number
          tuples_fetched: number
          index_size_bytes: number
          index_size_pretty: string
        }[]
      }
      hold_events_orfaos: {
        Args: never
        Returns: {
          sem_sessao: number
          sem_fim: number
          sem_sessao_e_fim: number
        }[]
      }
      hold_events_marcar_orfaos: {
        Args: { p_dry_run?: boolean }
        Returns: number
      }
      check_ip_allowed: {
        Args: { p_ip_address: string; p_user_id: string }
        Returns: boolean
      }
      check_ip_in_cidr: {
        Args: { p_cidr: string; p_ip: string }
        Returns: boolean
      }
      check_login_lockout: { Args: { p_email: string }; Returns: Json }
      check_rate_limit: {
        Args: { _endpoint: string; _ip_address: string; _user_id?: string }
        Returns: Json
      }
      check_rls_enabled: { Args: { table_name: string }; Returns: boolean }
      check_table_bloat: {
        Args: never
        Returns: {
          dead_ratio: number
          dead_tuples: number
          live_tuples: number
          relname: string
          schemaname: string
        }[]
      }
      claim_next_dialer_contact: {
        Args: { p_campaign_id: string }
        Returns: Json[]
      }
      cleanup_expired_challenges: { Args: never; Returns: undefined }
      cleanup_old_data: { Args: never; Returns: undefined }
      cleanup_old_logs: { Args: never; Returns: undefined }
      dblink: { Args: { "": string }; Returns: Record<string, unknown>[] }
      dblink_cancel_query: { Args: { "": string }; Returns: string }
      dblink_close: { Args: { "": string }; Returns: string }
      dblink_connect: { Args: { "": string }; Returns: string }
      dblink_connect_u: { Args: { "": string }; Returns: string }
      dblink_current_query: { Args: never; Returns: string }
      dblink_disconnect:
        | { Args: never; Returns: string }
        | { Args: { "": string }; Returns: string }
      dblink_error_message: { Args: { "": string }; Returns: string }
      dblink_exec: { Args: { "": string }; Returns: string }
      dblink_fdw_validator: {
        Args: { catalog: unknown; options: string[] }
        Returns: undefined
      }
      dblink_get_connections: { Args: never; Returns: string[] }
      dblink_get_notify:
        | { Args: { conname: string }; Returns: Record<string, unknown>[] }
        | { Args: never; Returns: Record<string, unknown>[] }
      dblink_get_pkey: {
        Args: { "": string }
        Returns: Database["public"]["CompositeTypes"]["dblink_pkey_results"][]
        SetofOptions: {
          from: "*"
          to: "dblink_pkey_results"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      dblink_get_result: {
        Args: { "": string }
        Returns: Record<string, unknown>[]
      }
      dblink_is_busy: { Args: { "": string }; Returns: number }
      exec_sql: { Args: { query: string }; Returns: Json }
      expire_parked_calls: { Args: never; Returns: number }
      get_agent_financial_leaderboard: {
        Args: { p_days?: number }
        Returns: {
          agent_name: string
          cac_cents: number
          deals_won: number
          estimated_cost_cents: number
          profit_cents: number
          revenue_cents: number
          roi_percent: number
          total_calls: number
          total_seconds: number
        }[]
      }
      get_agent_performance: { Args: never; Returns: Json }
      get_agents_with_active_calls: { Args: never; Returns: Json }
      get_auth_agent_id: { Args: never; Returns: string }
      get_call_history_with_summaries: {
        Args: {
          p_limit?: number
          p_offset?: number
          p_search?: string
          p_sentiment?: string
          p_status?: string
        }
        Returns: Json
      }
      get_call_queues_overview: { Args: never; Returns: Json }
      get_call_volume_stats: { Args: never; Returns: Json }
      get_dashboard_stats: { Args: never; Returns: Json }
      agent_quality_ranking: {
        Args: { p_since: string }
        Returns: {
          agent_name: string
          total_calls: number
          mos_avg: number | null
          sla_pct: number | null
          alerts_count: number
          alerts_per_agent: number
        }[]
      }
      get_agent_quality_ranking: {
        Args: { p_hours?: number }
        Returns: {
          agent_name: string
          total_calls: number
          mos_avg: number | null
          sla_pct: number | null
        }[]
      }
      security_alert_sources: {
        Args: { p_since: string }
        Returns: { source_type: string; total: number }[]
      }
      get_contact_interaction_metrics: {
        Args: { p_days?: number }
        Returns: Json
      }
      get_optimistic_lock_stats: {
        Args: { p_since: string; p_table?: string | null }
        Returns: Json
      }
      get_sla_compliance: {
        Args: { p_days?: number }
        Returns: {
          channel: string | null
          total: number
          breached: number
          compliance_pct: number | null
        }[]
      }
      get_webhook_flush_daily: {
        Args: { p_days?: number }
        Returns: {
          day: string
          sent: number
          failed: number
          avg_age_ms: number | null
          avg_duration_ms: number | null
          runs: number
        }[]
      }
      get_cron_health: {
        Args: never
        Returns: {
          jobname: string
          schedule: string
          active: boolean
          last_status: string | null
          last_start: string | null
          last_end: string | null
          last_duration_seconds: number | null
          runs_24h: number
          failures_24h: number
          hours_since_last: number | null
          expected_every_minutes: number | null
          state: string
        }[]
      }
      get_database_health_snapshot: { Args: never; Returns: Json }
      get_profile_role: { Args: { _user_id: string }; Returns: string }
      get_queue_stats: { Args: never; Returns: Json }
      get_top_slow_queries: { Args: { p_limit?: number }; Returns: Json }
      get_user_agent_id: { Args: never; Returns: string }
      get_user_agent_name: { Args: never; Returns: string }
      get_user_role: { Args: never; Returns: string }
      get_user_roles: {
        Args: { _user_id: string }
        Returns: Database["public"]["Enums"]["app_role"][]
      }
      gravacao_atendentes_visiveis: { Args: never; Returns: string[] }
      gravacao_registrar_escuta: {
        Args: { p_finalidade?: string; p_gravacao: string }
        Returns: Json
      }
      has_permission: {
        Args: { _permission_name: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      ia_reservar: { Args: { p_funcao: string }; Returns: Json }
      increment_weekly_stats: {
        Args: {
          p_agent_id: string
          p_avg_performance?: number | null
          p_avg_satisfaction?: number | null
          p_badges?: number
          p_calls?: number
          p_duration_seconds?: number
          p_points?: number
          p_week_start: string
        }
        Returns: {
          agent_id: string
          avg_performance: number
          avg_satisfaction: number
          badges_earned: number
          created_at: string
          id: string
          points_earned: number
          total_calls: number
          total_duration_seconds: number
          updated_at: string
          week_start: string
        }
      }
      is_active_agent: { Args: { _agent_name: string }; Returns: boolean }
      is_admin: { Args: never; Returns: boolean }
      is_admin_or_supervisor: { Args: never; Returns: boolean }
      is_admin_user: { Args: { _user_id: string }; Returns: boolean }
      is_supervisor: { Args: never; Returns: boolean }
      ligacao_arquivar: { Args: { p_ligacao: string; p_motivo: string }; Returns: undefined }
      ligacao_ouvivel: { Args: { p_ligacao: string }; Returns: boolean }
      ligacao_reabrir: { Args: { p_ligacao: string; p_motivo: string }; Returns: undefined }
      ligacoes_arquivadas: {
        Args: never
        Returns: {
          arquivada_em: string
          arquivada_por_nome: string
          atendente_nome: string
          cliente_nome: string
          duracao_segundos: number
          iniciada_em: string
          ligacao_id: string
          motivo: string
          telefone: string
        }[]
      }
      minha_equipe: { Args: never; Returns: Json }
      log_audit_event: {
        Args: {
          p_action: string
          p_details?: Json
          p_resource_id?: string
          p_resource_type: string
        }
        Returns: string
      }
      log_index_drop_copy: {
        Args: { p_index_name: string; p_table_name: string }
        Returns: string
      }
      log_rls_event: {
        Args: { p_details?: Json; p_operation: string; p_table_name: string }
        Returns: undefined
      }
      match_kb_articles: {
        Args: {
          filter_category_id?: string
          match_count: number
          match_threshold: number
          query_embedding: string
        }
        Returns: {
          category_id: string
          content: string
          excerpt: string
          helpful_count: number
          id: string
          similarity: number
          slug: string
          status: string
          tags: string[]
          title: string
          updated_at: string
          view_count: number
        }[]
      }
      notify_bloat_hotspots: { Args: never; Returns: Json }
      notify_idle_indexes: { Args: never; Returns: Json }
      recalc_deal_health: { Args: { p_deal_id: string }; Returns: undefined }
      record_failed_login: {
        Args: { p_email: string; p_ip_address?: string; p_user_agent?: string }
        Returns: Json
      }
      record_successful_login: {
        Args: { p_email: string; p_ip_address?: string; p_user_agent?: string }
        Returns: undefined
      }
      record_trunk_usage: {
        Args: {
          p_call_session_id: string
          p_ended_at: string
          p_failover_reason?: string
          p_original_trunk_id?: string
          p_started_at: string
          p_trunk_id: string
          p_was_failover?: boolean
        }
        Returns: string
      }
      reset_public_index_stats: { Args: never; Returns: Json }
      reorder_dialer_favorites: { Args: { p_changes: Json }; Returns: number }
      rollback_migration: {
        Args: { p_reason: string; p_version: string }
        Returns: boolean
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      snapshot_deals_daily: { Args: never; Returns: Json }
      validate_audit_insert: { Args: never; Returns: boolean }
      vincular_login_ramal_pessoa: {
        Args: {
          p_confirmar?: boolean
          p_login: string
          p_pessoa: string
          p_ramal: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "supervisor" | "agent" | "viewer"
      voip_provider:
        | "nvoip"
        | "directcall"
        | "totalvoice"
        | "generic"
        | "wavoip"
    }
    CompositeTypes: {
      dblink_pkey_results: {
        position: number | null
        colname: string | null
      }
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      app_role: ["admin", "supervisor", "agent", "viewer"],
      voip_provider: ["nvoip", "directcall", "totalvoice", "generic", "wavoip"],
    },
  },
} as const
