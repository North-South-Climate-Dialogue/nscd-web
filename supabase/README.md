# NSCD Backend — How It Works

This document explains how the NSCD app stores and manages data.
No coding knowledge required to understand this!

---

## The Big Picture

The NSCD app has two types of information to manage:

1. **The vocabulary content** — the actual climate words, their Chinese translations, definitions, and example sentences.
2. **User progress** — which words each person has completed.

These two types of information are stored in **different places**, for a good reason. Here's why.

---

## Where the Vocabulary Content Lives — Local File

All 149 climate vocabulary words are stored in a single file on the app's own server:

```
data/vocabulary.json
```

Think of this like a **laminated reference card** — it never changes unless we deliberately update it. Every word has a unique ID (called a "slug") that looks like this:

| English Word | Unique ID (slug) |
|---|---|
| Carbon Neutrality | `carbon-neutrality` |
| Net Zero | `net-zero` |
| Dual Carbon Goals | `dual-carbon-goals` |
| "1+N" Policy Framework | `1-plus-n-policy-framework` |

This ID is the key that connects the vocabulary content to the user's progress.

**Why store it locally instead of in a database?**
- The vocabulary list doesn't change often — it doesn't need to be in a live database.
- It's faster to read from a local file than to make a database request every time.
- It keeps the database simple and cheap to run.

---

## Where User Progress Lives — Supabase

[Supabase](https://supabase.com) is the app's online database. It handles two things:

### 1. User Accounts (Authentication)
When someone signs up for NSCD, Supabase creates their account and handles their login securely. We never store passwords ourselves — Supabase takes care of all of that.

When a new user signs up, the database **automatically** creates a profile for them. No manual work needed.

### 2. Vocabulary Progress
Every time a user completes a vocabulary word, the app saves a small record to Supabase that looks like this:

| Field | Example | What it means |
|---|---|---|
| `user_id` | `a1b2c3...` | Which user completed it |
| `vocab_id` | `carbon-neutrality` | Which word they completed |
| `completed` | `true` | Whether it's done |
| `completed_at` | `2026-05-18 10:32:00` | When they completed it |

That's it. Supabase does **not** store the word definitions, translations, or quiz answers — just the completion record.

---

## How They Connect

Here's the flow when a user completes a word:

```
User completes "Carbon Neutrality"
        ↓
App looks up the word's ID from vocabulary.json
        → ID is "carbon-neutrality"
        ↓
App saves to Supabase:
        → user_id: "this user"
        → vocab_id: "carbon-neutrality"
        → completed: true
```

And when the app loads a user's progress page:

```
App fetches all completed vocab_ids from Supabase
        → ["carbon-neutrality", "net-zero", "methane", ...]
        ↓
App reads the full word details from vocabulary.json
        → looks up each ID to get the word, translation, definition
        ↓
Shows the user their completed words with full content
```

The `vocab_id` slug is the **bridge** between the two systems.

---

## Privacy & Security

- Each user can **only see their own progress** — it's impossible for one user to read another user's data. This is enforced at the database level (called "Row Level Security").
- Users are automatically **siloed** from each other. Even if someone tried to access another user's data, the database would refuse.

---

## The Three Helper Functions

The app uses three simple functions to talk to Supabase:

### `markVocabCompleted("carbon-neutrality")`
> "This user just finished the word 'Carbon Neutrality'. Save it."

Saves a completion record. Safe to call multiple times — it won't create duplicates.

### `getUserProgress()`
> "Give me a list of everything this user has completed."

Returns all completed words for the logged-in user, most recent first. The frontend uses this to show progress stats and highlight finished words.

### `isVocabCompleted("carbon-neutrality")`
> "Has this user already completed 'Carbon Neutrality'? Yes or no."

Returns `true` or `false`. Useful for showing a checkmark on a word card, or skipping already-completed words in the quiz.

---

## File Map

```
Web/
├── data/
│   └── vocabulary.json          ← All 149 climate words (local, not in database)
│
├── supabase/
│   ├── migrations/
│   │   └── 001_initial_schema.sql  ← Instructions for setting up the database tables
│   └── README.md                ← This file
│
└── lib/
    └── supabase/
        ├── client.ts            ← Opens the connection to Supabase
        ├── types.ts             ← Describes the shape of data in the database
        └── vocabulary-progress.ts  ← The three helper functions above
```

---

## Learning Path and Translations (migrations 004 and 005)

These support the plan in `docs/webgame-redesign-plan.md`. No page uses them yet.

| Table | What it holds |
|---|---|
| `user_profiles` | Now also the user's track and whether they say they're bilingual |
| `unit_progress` | Best quiz score per unit, and when the unit was passed (80%) |
| `proposed_terms` | Community terms: in review, live, returned or hidden |
| `term_reviews` | Approvals, rejections, suggested fixes and reports |

The database enforces the rules, so the website can't bypass them:

- A term goes live after **two approvals** from people who didn't write or edit it.
- Reviewers must have passed 3 units, or have marked themselves as bilingual.
- Editing a term cancels its earlier approvals.
- One report hides a live term until it is fixed and approved again.

The app talks to these tables through `lib/supabase/learning.ts` and `lib/supabase/community-terms.ts`.

**Making someone a facilitator:** in Supabase, open Table Editor → `user_profiles` and set `is_facilitator` to true. Users can't change this themselves.

---

## Running the Migrations

In the Supabase dashboard, open the SQL Editor, paste in one file at a time from `supabase/migrations/`, in number order, and click Run. Skip files that have already been run. If 004 or 005 fails, it changes nothing.

004 and 005 are safe to run while the site is live.

**Before the Mandarin-speaker track launches:** the original rule of one progress row per user per word must be dropped, and `lib/supabase/vocabulary-progress.ts` and `lib/progress/index.ts` must save and read by `track`. Until then, a word can only be learned on one track.
