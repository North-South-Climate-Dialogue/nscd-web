-- ============================================================
-- NSCD — Let users un-learn words and reset their progress
-- ============================================================
-- 001 gave vocabulary_progress no delete policy, so row level
-- security silently ignored every delete from the site.
-- ============================================================

begin;

drop policy if exists "Users can delete own progress" on public.vocabulary_progress;

create policy "Users can delete own progress"
  on public.vocabulary_progress for delete
  using (auth.uid() = user_id);

commit;
