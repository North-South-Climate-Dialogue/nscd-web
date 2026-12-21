# NSCD web game redesign plan

Dec 14, 2026 · Hailin Wang

> This is a snapshot of the shared planning doc. Update this file as decisions are made, so the repo always holds the current plan.

## Summary

The NSCD web game becomes one guided path: visitors pick their language, learn climate terms unit by unit, and pass a short quiz to unlock each next level. A shared translations section lets English and Mandarin speakers propose new terms and approve each other's work; a term that two users approve joins the game for everyone.

The plan has three parts:

- **Language choice on the front page.** English speakers learn climate terms in Mandarin (today's game). Mandarin speakers get a mirrored version that teaches the same terms in English.
- **Learning path.** Terms are grouped into units of 8–12. Each unit ends in a short quiz; a score of 80% or more unlocks the next level.
- **Translations section.** Users propose new terms, translations and example sentences. Two other users must approve a proposal before it becomes part of the game.

Today the game has no levels, no units and no saved scores, and only English speakers are served. Supabase stores only accounts and which words each person has learned. Most of this plan therefore adds new pieces rather than rebuilding existing ones.

## Front page language choice

The front page asks each new visitor one question, in both languages: **"I speak English" / "我说中文"**. The answer picks their learning track:

| Visitor speaks | They learn | Track |
| --- | --- | --- |
| English | Climate terms in Mandarin, with pinyin | English-speaker track (today's game, reorganized into units) |
| Mandarin | Climate terms in English, with English pronunciation help | Mandarin-speaker track (new) |

How the choice behaves:

- **Asked once.** The choice is remembered in the browser, and on the account for signed-in users, so returning visitors go straight to their track.
- **Easy to switch.** A language switch in the navigation bar lets anyone change tracks at any time, for example a bilingual user who wants to try both.
- **Separate progress.** Each track keeps its own levels and scores. Learned words are tracked per track too.
- **Everyone shares the translations section.** Both groups use it and approve each other's proposals.

The Mandarin-speaker track also needs the site's own text (menus, buttons, instructions) in Chinese. Today every page is written in English only.

## Learning path

The game becomes a sequence of levels. Each level is one unit of 8–12 terms, studied with flashcards and closed by a 10-question quiz. A quiz score of 80% or more unlocks the next level; retries are unlimited.

**Units.** The 149 existing terms are regrouped into roughly 14 units, ordered from basic to advanced. The 9 current categories are too uneven to use as units directly: "Policies & Cooperation" has 38 terms and "Technology" has 4. Large categories split into several units; small ones merge. The draft grouping is in [`data/units.json`](../data/units.json), kept apart from the vocabulary spreadsheet so regenerating the word list does not wipe it. Words, titles and order can change freely, but once the levels launch a unit's `id` must stay the same, because saved scores use it.

**One quiz system.** Today the site has two similar games, "Quiz" and "Test your understanding". Both are folded into the unit quiz, which reuses the existing question types:

- fill in the blank in an example sentence
- match a term to its translation or definition
- pick the missing character (Mandarin) or the missing letters (English)

**Level map.** A simple map shows every level as locked, open or passed, with the best score on each passed level.

**Skipping ahead.** Any locked level's own quiz can be taken straight away. Passing it opens every level up to the next one, so fluent speakers are not stuck on level 1.

**Without an account.** Visitors can play without signing up; their progress stays in their browser. Signing up saves progress across devices, and browser progress is moved to the account on sign-up, as already happens for learned words.

**Community words.** Terms approved through the translations section go into their own "Community words" levels, added at the end of the path. This way levels a player has already passed never change under them.

## Mandarin-speaker track

The Mandarin-speaker track mirrors the English one: the same units, levels and quiz, with the languages swapped. A player sees the Chinese term and learns the English one, with instructions and menus in Chinese.

| Part of the game | English-speaker track (today) | Mandarin-speaker track |
| --- | --- | --- |
| Term being learned | Chinese term, e.g. 气候 | English term, e.g. Climate |
| Pronunciation help | Pinyin plus an English-style guide | English pronunciation guide for Mandarin speakers |
| Definitions and answer choices | English | Chinese |
| Fill-in-the-blank sentence | Chinese example sentence | English example sentence |
| Missing-piece question | Pick the missing Chinese character | Pick or type the missing letters |
| Site text (menus, buttons) | English | Chinese |

The vocabulary file already has most of what this track needs: every term has the English word, the Chinese term, and the example sentence in both languages. Three things are missing and must be written before launch:

- **Chinese definitions.** Each term's definition and its two wrong answer choices exist only in English (149 terms × 3 sentences).
- **English pronunciation help.** The current pronunciation guide teaches Mandarin sounds to English speakers. The new track needs the reverse, for example a simple respelling or phonetic symbols for each English term.
- **Chinese site text.** Every menu, button, heading and instruction on the game pages needs a Chinese version.

The Chinese definitions could be drafted with machine translation, then checked by a bilingual team member or put through the translations section.

## Funny wrong answers

**Status: live since Dec 14, 2026** (commit `9f1dae1`).

Multiple-choice questions include one deliberately absurd wrong answer that sounds official at first glance. It makes the quiz more fun to play and to share, and still tests whether the player read carefully.

**How it works.**

- Each term has one hand-written funny wrong answer in [`data/funny-answers.json`](../data/funny-answers.json), keyed by the term's ID. It is kept separate from the vocabulary spreadsheet so regenerating `vocabulary.json` does not wipe it. To change a joke, edit its line; to remove one, delete the line.
- In definition questions, the funny answer replaces one of the two serious wrong answers in about 1 of every 3 questions (`FUNNY_ANSWER_RATE` in `lib/quiz/understanding.ts`), so the quiz stays a real test.
- Picking it shows "Tempting, but no", followed by the correct definition. That way the joke is never the last thing a player reads.

**Writing rules.**

- It must sound like a definition: same length, same formal tone as the real one.
- It must be clearly false once read closely, and never a believable climate myth that someone could remember as fact.
- No jokes about people, countries, cultures, or anyone harmed by climate change. These 15 terms deliberately have no funny answer: debt, climate refugee, migration, climate justice, climate vulnerability, disaster risk, food security, extinction, loss, climate crisis, dual carbon goals, ecological civilization, "1+N" policy framework, Belt and Road Initiative, Beautiful China.
- The Mandarin-speaker track needs its own funny answers written by a native speaker; translated jokes rarely land.

**Examples.**

| Term | Funny wrong answer |
| --- | --- |
| Climate (气候) | The long-term mood of a region, typically averaged over its last 30 group chats. |
| Carbon Dioxide (二氧化碳) | A gas made of one carbon atom and two oxygen atoms who are no longer speaking to each other. |
| Ecosystem (生态系统) | An operating system for frogs, currently on version 14.2. |
| Investment | The act of buying a new vest, especially just before winter. |
| Battery Storage | The kitchen drawer containing 40 batteries, none of which work. |

## Translations section

A proposed term goes live once two other users approve it, with no required sign-off from the NSCD team. Both English and Mandarin speakers can propose terms and approve each other's proposals. Signing in is required to propose or review.

```mermaid
flowchart LR
    P[Proposed] -->|submit| R[In review]
    R -->|2 approvals| L[Live in the game]
    R -->|rejected| A[Returned to author]
    A -->|edit and resubmit| P
    L -->|reported| H[Hidden after a report]
    H -->|sent for a fix| A
```

A rejected or reported term goes back to its author, then through review again before it returns to the game.

**What a proposal includes.** A term needs every field the game uses, so the form asks for them all, with the proposer filling in what they know and reviewers able to suggest the rest:

- English term and Chinese term
- pinyin
- a short definition (English and Chinese)
- an example sentence in both languages
- a suggested category

**Rules that keep two-user approval trustworthy.** With no team check, these rules do the quality control:

- No one can approve their own proposal.
- The two approvals must come from two different accounts.
- Only users who have passed at least 3 levels, or who mark themselves as fluent in both languages, can review.
- A reviewer can approve, reject, or suggest a fix. A rejection sends the proposal back to its author with the reviewer's note.
- Any user can report a live community term. A reported term is hidden from the game until it is fixed and re-approved.
- Each community term shows who proposed it and who approved it.

**Where approved terms go.** An approved term appears in the glossary straight away and is added to the "Community words" levels in both tracks.

## Backend changes (Supabase)

**Status: live in Supabase since Dec 21, 2026. The level pages use the unit scores; nothing uses the community-words part yet.** See `supabase/migrations/004_learning_path.sql` and `005_community_terms.sql`, and the setup steps in `supabase/README.md`.

The backend needs three new tables and three new columns; nothing that works today has to be rebuilt. The 149 core terms stay in the vocabulary file in the code. Community terms live in Supabase, and the site merges both lists when a page loads.

| Change | What it stores | Needed for |
| --- | --- | --- |
| `user_profiles`: new `learning_track` column | Each user's track: English speaker or Mandarin speaker | Language choice |
| `user_profiles`: new `is_bilingual` column | Whether the user says they are fluent in both languages | Translations section |
| `vocabulary_progress`: new `track` column | Which track a learned word belongs to | Language choice |
| New table `unit_progress` | Per user, track and unit: best quiz score and when the unit was passed | Learning path |
| New table `proposed_terms` | Each proposed term with all its fields, who proposed it, and its status (in review, live, returned, hidden) | Translations section |
| New table `term_reviews` | One row per reviewer per proposal: approve, reject, suggest a fix, or report, with a note | Translations section |

The database itself enforces the approval rules, so they cannot be bypassed from the website: a reviewer cannot review their own proposal or vote twice, and a proposal becomes live automatically once it has two approvals and no open rejection.

**Unused tables.** Five collaboration tables from an earlier plan (`glossary_contributions`, `workshop_cohorts`, `cohort_members`, `collaborative_tasks`, `task_submissions`) are not used by any page. `proposed_terms` and `term_reviews` replace `glossary_contributions`. The others can be removed to simplify the database, or kept if workshop cohorts are still planned.

## Build order

**Phase 1 status:** the level map (`/learning/levels`), level pages and quizzes are built. The word grouping in `data/units.json` is still a draft for the team to review. Level names and words can change, but a level's `id` must stay the same once people have played it.

The work splits into four phases, each usable on its own. Phase 1 starts first because it needs no new content and improves the game for today's players right away.

```mermaid
flowchart LR
    P1["Phase 1: Learning path<br/>Units of 8–12 terms<br/>Unit quiz, 80% to pass<br/>Level map, skip-ahead<br/>English track first"]
    P2["Phase 2: Mandarin track<br/>Language choice page<br/>Mirrored quiz questions<br/>Chinese site text<br/>Language switch in menu"]
    P3["Phase 3: Translations<br/>Propose a term<br/>Review and approve<br/>Two-approval rule<br/>Report and hide"]
    P4["Phase 4: Community words<br/>Approved terms in game<br/>Community levels<br/>In both tracks"]
    W["Writing, alongside Phases 1–2<br/>Chinese definitions, pronunciation, site text"]
    P1 --> P2 --> P3 --> P4
    W -.-> P2
```

The Chinese definitions, English pronunciation guide and Chinese site text are writing work, not code. They can start alongside Phase 1 so Phase 2 is not held up waiting for them.

## Open questions

- [ ] **Unit grouping:** does the team agree with the draft in `data/units.json`, including the Chinese titles?
- [ ] **Pass mark:** is 80% right, and should the quiz be 10 questions?
- [ ] **Who can review:** is "passed 3 levels, or fluent in both languages" the right bar?
- [ ] **Cross-language approval:** should one of the two approvals have to come from each language group?
- [ ] **Chinese content:** who writes or checks the Chinese definitions, English pronunciation guide and Chinese site text?
- [ ] **Old collaboration tables:** remove them, or keep them for future workshop cohorts?
- [ ] **Existing pages:** do the current glossary, flashcards and pinyin guide stay as separate pages, or move inside the levels?
