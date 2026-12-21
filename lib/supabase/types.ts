// ------------------------------------------------------------
// Database types for NSCD MVP
// Mirrors the schema in supabase/migrations/ (001, 004, 005)
//
// When you're ready to use Supabase's auto-generated types,
// run:  npx supabase gen types typescript --project-id <your-id>
// and replace this file with the output.
// ------------------------------------------------------------

// What the user is learning (004_learning_path.sql):
//   learn_mandarin = English speakers · learn_english = Mandarin speakers
export type LearningTrack = 'learn_mandarin' | 'learn_english'

export type Database = {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string
          created_at: string
          is_facilitator: boolean
          learning_track: LearningTrack | null
          is_bilingual: boolean
        }
        // Rows are created by the sign-up trigger
        Insert: never
        // The only two columns users may change
        Update: {
          learning_track?: LearningTrack | null
          is_bilingual?: boolean
        }
      }
      vocabulary_progress: {
        Row: {
          id: string
          user_id: string
          vocab_id: string
          track: LearningTrack
          completed: boolean
          completed_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          vocab_id: string
          track?: LearningTrack
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          vocab_id?: string
          track?: LearningTrack
          completed?: boolean
          completed_at?: string | null
          created_at?: string
          updated_at?: string
        }
      }
    }
  }
}

// Convenience row types
export type VocabularyProgressRow =
  Database['public']['Tables']['vocabulary_progress']['Row']

export type UserProfileRow =
  Database['public']['Tables']['user_profiles']['Row']

// ------------------------------------------------------------
// Tables below are read-only for the app. They change only through
// the database functions wrapped in learning.ts and community-terms.ts.
// ------------------------------------------------------------

export interface UnitProgressRow {
  user_id: string
  track: LearningTrack
  unit_id: string
  best_score: number // percent, 0–100
  attempts: number
  passed_at: string | null
  created_at: string
  updated_at: string
}

export type TermStatus = 'in_review' | 'live' | 'returned' | 'hidden'

export interface ProposedTermRow {
  id: string
  english: string
  chinese: string
  pinyin: string | null
  definition_en: string | null
  definition_zh: string | null
  example_en: string | null
  example_zh: string | null
  category: string | null
  status: TermStatus
  revision: number
  proposed_by: string | null
  last_edited_by: string | null
  live_at: string | null
  created_at: string
  updated_at: string
}

export interface TermReviewRow {
  id: string
  term_id: string
  revision: number
  reviewer_id: string | null
  decision: 'approve' | 'reject' | 'suggest_fix' | 'report'
  note: string | null
  created_at: string
}

/** A live community term, with display names for credit. */
export interface CommunityTerm {
  id: string
  english: string
  chinese: string
  pinyin: string
  definition_en: string
  definition_zh: string
  example_en: string
  example_zh: string
  category: string
  live_at: string
  proposed_by: string
  approved_by: string[]
}
