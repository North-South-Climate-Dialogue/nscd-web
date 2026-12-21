-- ============================================================
-- NSCD — Community terms (translations section)
-- ============================================================
-- Plan: docs/webgame-redesign-plan.md. Run after 004.
--
-- This migration adds:
--   1. proposed_terms  — community terms and their status
--   2. term_reviews    — votes, fix suggestions and reports
--   3. can_review_terms()
--   4. propose_term / revise_term / review_term / report_term
--   5. get_community_terms() — live terms with credits
--
--   in_review --2 approvals--> live --report--> hidden
--       |                                          |
--       +--reject--> returned     author edits <---+
--                       |              |
--                       +--------------+--> in_review
--
-- Nobody writes to these tables directly. Every change goes
-- through the functions in section 4, which enforce the rules.
--
-- Replaces glossary_contributions (003), which no page uses.
-- That table is left in place until the team decides on it.
-- ============================================================

begin;

-- ------------------------------------------------------------
-- 1. PROPOSED TERMS
--    A proposer may leave fields blank, but a term needs all of
--    them before it can go live.
-- ------------------------------------------------------------

create table if not exists public.proposed_terms (
  id              uuid        primary key default gen_random_uuid(),

  english         text        not null check (char_length(english) between 1 and 120),
  chinese         text        not null check (char_length(chinese) between 1 and 60),
  pinyin          text        check (char_length(pinyin) <= 200),
  definition_en   text        check (char_length(definition_en) <= 600),
  definition_zh   text        check (char_length(definition_zh) <= 600),
  example_en      text        check (char_length(example_en) <= 600),
  example_zh      text        check (char_length(example_zh) <= 600),
  -- Same 9 values as CATEGORIES in types/vocabulary.ts
  category        text        check (category in (
                    'Basic Concept', 'Greenhouse gases', 'Energy',
                    'Natural Environment', 'Agriculture', 'Technology',
                    'Social Impact', 'Policies & Cooperation', 'Green Lifestyle')),

  status          text        not null default 'in_review'
                  check (status in ('in_review', 'live', 'returned', 'hidden')),

  -- Goes up with every edit. Votes count only for the revision they
  -- were cast on, so an edited term always needs two new approvals.
  revision        int         not null default 1,

  -- set null, not cascade: a live term outlives its author's account
  proposed_by     uuid        references auth.users (id) on delete set null,
  last_edited_by  uuid        references auth.users (id) on delete set null,

  live_at         timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  constraint proposed_terms_live_is_complete check (
    status <> 'live' or (
      pinyin is not null and category is not null
      and definition_en is not null and definition_zh is not null
      and example_en is not null and example_zh is not null
    )
  )
);

-- The same pair can't be proposed twice while one is active
create unique index if not exists proposed_terms_active_pair_idx
  on public.proposed_terms (lower(english), chinese)
  where status <> 'returned';

create index if not exists proposed_terms_status_idx
  on public.proposed_terms (status);
create index if not exists proposed_terms_proposed_by_idx
  on public.proposed_terms (proposed_by);

drop trigger if exists set_proposed_terms_updated_at on public.proposed_terms;
create trigger set_proposed_terms_updated_at
  before update on public.proposed_terms
  for each row execute procedure public.set_updated_at();


-- ------------------------------------------------------------
-- 2. TERM REVIEWS
--    approve     = counts towards the two approvals
--    reject      = sends the term back to its author (needs a note)
--    suggest_fix = a note for the author; the term stays in review
--    report      = hides a live term (needs a note)
-- ------------------------------------------------------------

create table if not exists public.term_reviews (
  id           uuid        primary key default gen_random_uuid(),
  term_id      uuid        not null references public.proposed_terms (id) on delete cascade,
  revision     int         not null,
  reviewer_id  uuid        references auth.users (id) on delete set null,
  decision     text        not null
               check (decision in ('approve', 'reject', 'suggest_fix', 'report')),
  note         text        check (char_length(note) <= 1000),
  created_at   timestamptz not null default now(),

  constraint term_reviews_note_required
    check (decision = 'approve' or note is not null)
);

-- One vote per person per revision. Reports are separate, so someone
-- who approved a term can still report it later.
create unique index if not exists term_reviews_one_vote_idx
  on public.term_reviews (term_id, revision, reviewer_id)
  where decision <> 'report';

create index if not exists term_reviews_reviewer_id_idx
  on public.term_reviews (reviewer_id);


-- ------------------------------------------------------------
-- 3. WHO CAN REVIEW
--    Fluent in both languages (self-declared), or 3 units passed.
-- ------------------------------------------------------------

create or replace function public.can_review_terms()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and is_bilingual
    )
    or (
      select count(*) from public.unit_progress
      where user_id = auth.uid() and passed_at is not null
    ) >= 3;
$$;


-- ------------------------------------------------------------
-- ROW LEVEL SECURITY — reading only; there are no write policies
-- ------------------------------------------------------------

alter table public.proposed_terms enable row level security;
alter table public.term_reviews   enable row level security;

revoke all on public.proposed_terms, public.term_reviews from anon, authenticated;
grant select on public.proposed_terms, public.term_reviews to authenticated;

create policy "Signed-in users can view the queue and live terms"
  on public.proposed_terms for select to authenticated
  using (status in ('in_review', 'live'));

create policy "Authors can view own proposals"
  on public.proposed_terms for select to authenticated
  using (auth.uid() = proposed_by);

create policy "Facilitators can view all proposals"
  on public.proposed_terms for select to authenticated
  using (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and is_facilitator
    )
  );

create policy "Reviewers can view own reviews"
  on public.term_reviews for select to authenticated
  using (auth.uid() = reviewer_id);

-- So authors can read the notes they need to act on
create policy "Authors can view reviews of own proposals"
  on public.term_reviews for select to authenticated
  using (
    exists (
      select 1 from public.proposed_terms t
      where t.id = term_id and t.proposed_by = auth.uid()
    )
  );

create policy "Facilitators can view all reviews"
  on public.term_reviews for select to authenticated
  using (
    exists (
      select 1 from public.user_profiles
      where id = auth.uid() and is_facilitator
    )
  );


-- ------------------------------------------------------------
-- 4. ACTIONS
-- ------------------------------------------------------------

-- Trim, and treat blank as missing
create or replace function public.clean_text(p text)
returns text
language sql
immutable
set search_path = ''
as $$ select nullif(btrim(p, E' \t\r\n'), '') $$;

create or replace function public.propose_term(
  p_english        text,
  p_chinese        text,
  p_pinyin         text default null,
  p_definition_en  text default null,
  p_definition_zh  text default null,
  p_example_en     text default null,
  p_example_zh     text default null,
  p_category       text default null
)
returns public.proposed_terms
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user  uuid := auth.uid();
  v_term  public.proposed_terms;
begin
  if v_user is null then
    raise exception 'You must be signed in to propose a term.';
  end if;
  if public.clean_text(p_english) is null or public.clean_text(p_chinese) is null then
    raise exception 'A proposal needs both an English and a Chinese term.';
  end if;

  insert into public.proposed_terms (
    english, chinese, pinyin, definition_en, definition_zh,
    example_en, example_zh, category, proposed_by, last_edited_by
  ) values (
    public.clean_text(p_english),       public.clean_text(p_chinese),
    public.clean_text(p_pinyin),
    public.clean_text(p_definition_en), public.clean_text(p_definition_zh),
    public.clean_text(p_example_en),    public.clean_text(p_example_zh),
    public.clean_text(p_category),      v_user, v_user
  )
  returning * into v_term;

  return v_term;
exception
  when unique_violation then
    raise exception 'This term has already been proposed.';
end;
$$;


-- Edit and resubmit. Sends every field, not just the changed ones.
-- Authors can edit until the term is live, and again if it is hidden.
-- Facilitators can too, so a term whose author has left isn't stuck.
create or replace function public.revise_term(
  p_term_id        uuid,
  p_english        text,
  p_chinese        text,
  p_pinyin         text default null,
  p_definition_en  text default null,
  p_definition_zh  text default null,
  p_example_en     text default null,
  p_example_zh     text default null,
  p_category       text default null
)
returns public.proposed_terms
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user  uuid := auth.uid();
  v_term  public.proposed_terms;
begin
  if v_user is null then
    raise exception 'You must be signed in to edit a term.';
  end if;

  select * into v_term from public.proposed_terms
  where id = p_term_id for update;

  if not found or (
    v_term.proposed_by is distinct from v_user
    and not exists (
      select 1 from public.user_profiles
      where id = v_user and is_facilitator
    )
  ) then
    raise exception 'You can only edit your own proposals.';
  end if;
  if v_term.status = 'live' then
    raise exception 'A live term cannot be edited. Report it first.';
  end if;
  if public.clean_text(p_english) is null or public.clean_text(p_chinese) is null then
    raise exception 'A proposal needs both an English and a Chinese term.';
  end if;

  update public.proposed_terms set
    english        = public.clean_text(p_english),
    chinese        = public.clean_text(p_chinese),
    pinyin         = public.clean_text(p_pinyin),
    definition_en  = public.clean_text(p_definition_en),
    definition_zh  = public.clean_text(p_definition_zh),
    example_en     = public.clean_text(p_example_en),
    example_zh     = public.clean_text(p_example_zh),
    category       = public.clean_text(p_category),
    status         = 'in_review',
    revision       = revision + 1,
    last_edited_by = v_user,
    live_at        = null
  where id = p_term_id
  returning * into v_term;

  return v_term;
exception
  when unique_violation then
    raise exception 'This term has already been proposed.';
end;
$$;


create or replace function public.review_term(
  p_term_id   uuid,
  p_decision  text,
  p_note      text default null
)
returns public.proposed_terms
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user  uuid := auth.uid();
  v_note  text := public.clean_text(p_note);
  v_term  public.proposed_terms;
begin
  if v_user is null then
    raise exception 'You must be signed in to review a term.';
  end if;
  if p_decision is null or p_decision not in ('approve', 'reject', 'suggest_fix') then
    raise exception 'Unknown decision.';
  end if;
  if not public.can_review_terms() then
    raise exception 'Pass 3 levels, or mark yourself as fluent in both languages, to review.';
  end if;
  if p_decision <> 'approve' and v_note is null then
    raise exception 'Please add a note so the author knows what to fix.';
  end if;

  -- Lock the term so two votes at the same moment are counted in turn
  select * into v_term from public.proposed_terms
  where id = p_term_id for update;

  if not found or v_term.status <> 'in_review' then
    raise exception 'This term is not in review.';
  end if;
  if v_user in (v_term.proposed_by, v_term.last_edited_by) then
    raise exception 'You cannot review a term you wrote or edited.';
  end if;
  if p_decision = 'approve' and (
    v_term.pinyin is null or v_term.category is null
    or v_term.definition_en is null or v_term.definition_zh is null
    or v_term.example_en is null or v_term.example_zh is null
  ) then
    raise exception 'This term is missing some fields. Suggest a fix instead.';
  end if;

  insert into public.term_reviews (term_id, revision, reviewer_id, decision, note)
  values (p_term_id, v_term.revision, v_user, p_decision, v_note);

  if p_decision = 'reject' then
    update public.proposed_terms set status = 'returned'
    where id = p_term_id returning * into v_term;
  elsif p_decision = 'approve' and (
    select count(*) from public.term_reviews
    where term_id = p_term_id
      and revision = v_term.revision
      and decision = 'approve'
  ) >= 2 then
    update public.proposed_terms set status = 'live', live_at = now()
    where id = p_term_id returning * into v_term;
  end if;

  return v_term;
exception
  when unique_violation then
    raise exception 'You have already reviewed this version.';
end;
$$;


-- Any signed-in user can report a live term. One report hides it.
create or replace function public.report_term(
  p_term_id  uuid,
  p_note     text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user  uuid := auth.uid();
  v_term  public.proposed_terms;
begin
  if v_user is null then
    raise exception 'You must be signed in to report a term.';
  end if;
  if public.clean_text(p_note) is null then
    raise exception 'Please say what is wrong with this term.';
  end if;

  select * into v_term from public.proposed_terms
  where id = p_term_id for update;

  if not found or v_term.status <> 'live' then
    raise exception 'Only live terms can be reported.';
  end if;

  insert into public.term_reviews (term_id, revision, reviewer_id, decision, note)
  values (p_term_id, v_term.revision, v_user, 'report', public.clean_text(p_note));

  update public.proposed_terms set status = 'hidden' where id = p_term_id;
end;
$$;


-- ------------------------------------------------------------
-- 5. LIVE TERMS, FOR THE GAME AND GLOSSARY
--    Open to visitors without an account. Returns display names
--    for credit, never user IDs or emails.
-- ------------------------------------------------------------

create or replace function public.get_community_terms()
returns table (
  id             uuid,
  english        text,
  chinese        text,
  pinyin         text,
  definition_en  text,
  definition_zh  text,
  example_en     text,
  example_zh     text,
  category       text,
  live_at        timestamptz,
  proposed_by    text,
  approved_by    text[]
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id, t.english, t.chinese, t.pinyin, t.definition_en, t.definition_zh,
    t.example_en, t.example_zh, t.category, t.live_at,
    coalesce(public.clean_text(author.raw_user_meta_data ->> 'display_name'), 'NSCD member'),
    array(
      select coalesce(public.clean_text(u.raw_user_meta_data ->> 'display_name'), 'NSCD member')
      from public.term_reviews r
      left join auth.users u on u.id = r.reviewer_id
      where r.term_id = t.id and r.revision = t.revision and r.decision = 'approve'
      order by r.created_at
    )
  from public.proposed_terms t
  left join auth.users author on author.id = t.proposed_by
  where t.status = 'live'
  order by t.live_at, t.id;
$$;


-- ------------------------------------------------------------
-- WHO CAN CALL WHAT
-- ------------------------------------------------------------

revoke execute on function
  public.can_review_terms(),
  public.propose_term(text, text, text, text, text, text, text, text),
  public.revise_term(uuid, text, text, text, text, text, text, text, text),
  public.review_term(uuid, text, text),
  public.report_term(uuid, text)
from public, anon;

grant execute on function
  public.can_review_terms(),
  public.propose_term(text, text, text, text, text, text, text, text),
  public.revise_term(uuid, text, text, text, text, text, text, text, text),
  public.review_term(uuid, text, text),
  public.report_term(uuid, text)
to authenticated;

grant execute on function public.get_community_terms() to anon, authenticated;

commit;
