-- ============================================================
-- NSCD — Learning path and language tracks
-- ============================================================
-- Plan: docs/webgame-redesign-plan.md
--
-- This migration adds:
--   1. learning_track + is_bilingual on user_profiles
--   2. track on vocabulary_progress
--   3. unit_progress (best quiz score + pass date per unit)
--   4. record_unit_score() — the only way to write a score
--
-- It also closes a hole in 001/003: users could edit every column
-- of their own profile, including is_facilitator.
--
-- Only adds to the database, so the current site keeps working
-- whether this runs before or after the next deploy.
--
-- Track values name what the user is LEARNING:
--   learn_mandarin = English speakers (today's game)
--   learn_english  = Mandarin speakers
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. USER PROFILES
-- ------------------------------------------------------------

alter table public.user_profiles
  -- null = the user has not answered the front-page question yet
  add column if not exists learning_track text
    check (learning_track in ('learn_mandarin', 'learn_english')),
  -- Self-declared "I'm fluent in both"; lets a user review proposals
  add column if not exists is_bilingual boolean not null default false;

-- Accounts created before the sign-up trigger existed have no row
insert into public.user_profiles (id)
select id from auth.users
on conflict (id) do nothing;

-- Users may change these two columns only. is_facilitator is set by
-- the NSCD team in the Supabase dashboard.
revoke insert, update, delete on public.user_profiles from anon, authenticated;
grant update (learning_track, is_bilingual) on public.user_profiles to authenticated;


-- ------------------------------------------------------------
-- 2. VOCABULARY PROGRESS — which track a learned word belongs to
--    All existing rows come from today's game: learn_mandarin.
--
--    The old unique (user_id, vocab_id) constraint stays for now,
--    because the live site's saves depend on it. Drop it in the
--    release that launches the learn_english track.
-- ------------------------------------------------------------

alter table public.vocabulary_progress
  add column if not exists track text not null default 'learn_mandarin'
    check (track in ('learn_mandarin', 'learn_english'));

create unique index if not exists vocabulary_progress_user_vocab_track_idx
  on public.vocabulary_progress (user_id, vocab_id, track);


-- ------------------------------------------------------------
-- 3. UNIT PROGRESS
--    One row per (user, track, unit). unit_id matches the unit
--    in the vocabulary file; units are not stored in the database.
-- ------------------------------------------------------------

create table if not exists public.unit_progress (
  user_id     uuid        not null references auth.users (id) on delete cascade,
  track       text        not null
              check (track in ('learn_mandarin', 'learn_english')),
  unit_id     text        not null check (unit_id ~ '^[a-z0-9-]{1,64}$'),
  best_score  smallint    not null check (best_score between 0 and 100),
  attempts    int         not null default 1,
  passed_at   timestamptz,            -- first pass; null = not passed yet
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  primary key (user_id, track, unit_id)
);

drop trigger if exists set_unit_progress_updated_at on public.unit_progress;
create trigger set_unit_progress_updated_at
  before update on public.unit_progress
  for each row execute procedure public.set_updated_at();

alter table public.unit_progress enable row level security;

revoke all on public.unit_progress from anon, authenticated;
grant select on public.unit_progress to authenticated;

create policy "Users can view own unit progress"
  on public.unit_progress for select
  using (auth.uid() = user_id);


-- ------------------------------------------------------------
-- 4. RECORD A UNIT SCORE
--    Keeps the best score. Once passed, a unit stays passed.
--
--    The quiz runs in the browser, so the database trusts the
--    reported score. It gates levels, nothing sensitive.
-- ------------------------------------------------------------

-- The pass mark, in one place (percent)
create or replace function public.unit_pass_mark()
returns int
language sql
immutable
set search_path = ''
as $$ select 80 $$;

create or replace function public.record_unit_score(
  p_track    text,
  p_unit_id  text,
  p_correct  int,
  p_total    int
)
returns public.unit_progress
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user   uuid := auth.uid();
  v_score  int;
  v_row    public.unit_progress;
begin
  if v_user is null then
    raise exception 'You must be signed in to save a score.';
  end if;
  if p_correct is null or p_total is null
     or p_total not between 1 and 100
     or p_correct not between 0 and p_total then
    raise exception 'Invalid score.';
  end if;

  v_score := (p_correct * 100) / p_total;   -- rounds down: 79.9 is not a pass

  insert into public.unit_progress as up
    (user_id, track, unit_id, best_score, passed_at)
  values (
    v_user, p_track, p_unit_id, v_score,
    case when v_score >= public.unit_pass_mark() then now() end
  )
  on conflict (user_id, track, unit_id) do update set
    best_score = greatest(up.best_score, excluded.best_score),
    attempts   = up.attempts + 1,
    passed_at  = coalesce(up.passed_at, excluded.passed_at)
  returning * into v_row;

  return v_row;
end;
$$;

revoke execute on function public.record_unit_score(text, text, int, int)
  from public, anon;
grant execute on function public.record_unit_score(text, text, int, int)
  to authenticated;

commit;
