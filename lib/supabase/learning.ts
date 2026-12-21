/**
 * lib/supabase/learning.ts
 *
 * Learning track and unit progress for signed-in users.
 * Database side: supabase/migrations/004_learning_path.sql
 *
 * Pass in the session-aware client from getBrowserSupabase() or
 * getServerSupabase(), as in vocabulary-progress.ts.
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import type { LearningTrack, UnitProgressRow } from './types'

async function requireUserId(supabase: SupabaseClient, caller: string): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error(`${caller}: no authenticated user`)
  return user.id
}

export interface LearningProfile {
  /** null until the user answers the front-page language question. */
  learningTrack: LearningTrack | null
  isBilingual: boolean
}

export async function getLearningProfile(supabase: SupabaseClient): Promise<LearningProfile> {
  const userId = await requireUserId(supabase, 'getLearningProfile')
  const { data, error } = await supabase
    .from('user_profiles')
    .select('learning_track, is_bilingual')
    .eq('id', userId)
    .maybeSingle()

  if (error) throw new Error(`getLearningProfile failed: ${error.message}`)
  return {
    learningTrack: data?.learning_track ?? null,
    isBilingual: data?.is_bilingual ?? false,
  }
}

export async function updateLearningProfile(
  supabase: SupabaseClient,
  changes: Partial<LearningProfile>,
): Promise<void> {
  const userId = await requireUserId(supabase, 'updateLearningProfile')
  // undefined fields are left out of the request, so they stay unchanged
  const { error } = await supabase
    .from('user_profiles')
    .update({
      learning_track: changes.learningTrack,
      is_bilingual: changes.isBilingual,
    })
    .eq('id', userId)

  if (error) throw new Error(`updateLearningProfile failed: ${error.message}`)
}

/** Every unit the user has attempted on one track. */
export async function getUnitProgress(
  supabase: SupabaseClient,
  track: LearningTrack,
): Promise<UnitProgressRow[]> {
  const userId = await requireUserId(supabase, 'getUnitProgress')
  const { data, error } = await supabase
    .from('unit_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('track', track)

  if (error) throw new Error(`getUnitProgress failed: ${error.message}`)
  return data ?? []
}

/**
 * Save a finished unit quiz. The database keeps the best score and decides
 * whether the unit is passed: check `passed_at` on the returned row.
 */
export async function recordUnitScore(
  supabase: SupabaseClient,
  input: { track: LearningTrack; unitId: string; correct: number; total: number },
): Promise<UnitProgressRow> {
  const { data, error } = await supabase.rpc('record_unit_score', {
    p_track: input.track,
    p_unit_id: input.unitId,
    p_correct: input.correct,
    p_total: input.total,
  })
  if (error) throw new Error(`recordUnitScore failed: ${error.message}`)
  return data as UnitProgressRow
}
