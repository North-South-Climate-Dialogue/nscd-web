/**
 * lib/supabase/community-terms.ts
 *
 * The translations section: propose, revise, review and report terms.
 * Database side: supabase/migrations/005_community_terms.sql
 *
 * The rules (two approvals, no self-review, who may review) are enforced by
 * the database. When it refuses an action it says why in plain English, so
 * these helpers pass its message through for the UI to show.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import type { CommunityTerm, ProposedTermRow, TermReviewRow } from './types'

/** Only english and chinese are required to propose; all are needed to go live. */
export interface TermFields {
  english: string
  chinese: string
  pinyin?: string
  definitionEn?: string
  definitionZh?: string
  exampleEn?: string
  exampleZh?: string
  category?: string
}

function toParams(f: TermFields) {
  return {
    p_english: f.english,
    p_chinese: f.chinese,
    p_pinyin: f.pinyin ?? null,
    p_definition_en: f.definitionEn ?? null,
    p_definition_zh: f.definitionZh ?? null,
    p_example_en: f.exampleEn ?? null,
    p_example_zh: f.exampleZh ?? null,
    p_category: f.category ?? null,
  }
}

async function call<T>(
  supabase: SupabaseClient,
  fn: string,
  params?: Record<string, unknown>,
): Promise<T> {
  const { data, error } = await supabase.rpc(fn, params)
  if (error) throw new Error(error.message)
  return data as T
}

// ── Reading ──────────────────────────────────────────────────

/** Live terms for the game and glossary. Works without an account. */
export async function getCommunityTerms(supabase: SupabaseClient): Promise<CommunityTerm[]> {
  return (await call<CommunityTerm[] | null>(supabase, 'get_community_terms')) ?? []
}

/** Terms waiting for approval, oldest first. */
export async function getReviewQueue(supabase: SupabaseClient): Promise<ProposedTermRow[]> {
  const { data, error } = await supabase
    .from('proposed_terms')
    .select('*')
    .eq('status', 'in_review')
    .order('created_at')
  if (error) throw new Error(error.message)
  return data ?? []
}

/** The user's own proposals with reviewers' notes, newest first. */
export async function getMyProposals(
  supabase: SupabaseClient,
): Promise<(ProposedTermRow & { term_reviews: TermReviewRow[] })[]> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('getMyProposals: no authenticated user')
  const { data, error } = await supabase
    .from('proposed_terms')
    .select('*, term_reviews(*)')
    .eq('proposed_by', user.id)
    .order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return data ?? []
}

export function canReviewTerms(supabase: SupabaseClient): Promise<boolean> {
  return call(supabase, 'can_review_terms')
}

// ── Actions ──────────────────────────────────────────────────

export function proposeTerm(supabase: SupabaseClient, fields: TermFields): Promise<ProposedTermRow> {
  return call(supabase, 'propose_term', toParams(fields))
}

/** Edit and resubmit. Send every field: anything left out is cleared. */
export function reviseTerm(
  supabase: SupabaseClient,
  termId: string,
  fields: TermFields,
): Promise<ProposedTermRow> {
  return call(supabase, 'revise_term', { p_term_id: termId, ...toParams(fields) })
}

/** A note is required unless approving. Returns the term with its new status. */
export function reviewTerm(
  supabase: SupabaseClient,
  termId: string,
  decision: 'approve' | 'reject' | 'suggest_fix',
  note?: string,
): Promise<ProposedTermRow> {
  return call(supabase, 'review_term', {
    p_term_id: termId,
    p_decision: decision,
    p_note: note ?? null,
  })
}

/** Hides a live term until it is fixed and approved again. */
export function reportTerm(supabase: SupabaseClient, termId: string, note: string): Promise<void> {
  return call(supabase, 'report_term', { p_term_id: termId, p_note: note })
}
