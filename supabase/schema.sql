-- Would You Rather — Supabase schema
-- Apply in the Supabase SQL editor. Safe to re-run.

-- ── Drop the old DailyPolly schema (one-time migration) ──────────────────────
-- Uncomment and run once to remove the legacy polling tables.
-- drop table if exists candidate_votes cascade;
-- drop table if exists submissions cascade;
-- drop table if exists votes cascade;
-- drop table if exists questions cascade;

-- ── Daily questions ──────────────────────────────────────────────────────────
-- ~10 shared questions per `day`, same for everyone, ordered by `position`.
create table if not exists daily_questions (
  id          uuid primary key default gen_random_uuid(),
  option_a    text not null check (char_length(option_a) between 1 and 80),
  option_b    text not null check (char_length(option_b) between 1 and 80),
  category    text,
  day         date not null,
  position    smallint not null,
  votes_a     integer not null default 0,
  votes_b     integer not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists daily_questions_day_pos_idx on daily_questions (day, position);

-- ── Category questions ───────────────────────────────────────────────────────
-- Endless free-play bank, tagged by category.
create table if not exists category_questions (
  id          uuid primary key default gen_random_uuid(),
  option_a    text not null check (char_length(option_a) between 1 and 80),
  option_b    text not null check (char_length(option_b) between 1 and 80),
  category    text not null,
  votes_a     integer not null default 0,
  votes_b     integer not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists category_questions_category_idx on category_questions (category);

-- ── Vote history ─────────────────────────────────────────────────────────────
-- One row per (voter, source, question). PK enforces the one-vote rule and powers
-- the no-repeat / least-recently-seen next-question logic.
create table if not exists vote_history (
  voter_id      text not null,          -- device uuid OR 'user:<auth uid>'
  source        text not null,          -- 'daily' | 'category'
  question_id   uuid not null,
  choice        char(1) not null,       -- 'a' | 'b'
  last_seen_at  timestamptz not null default now(),
  created_at    timestamptz not null default now(),
  primary key (voter_id, source, question_id)
);
create index if not exists vote_history_recycle_idx
  on vote_history (voter_id, source, last_seen_at);

-- ── Profiles (phase 2 — accounts) ────────────────────────────────────────────
create table if not exists profiles (
  user_id     uuid primary key references auth.users on delete cascade,
  created_at  timestamptz not null default now()
);

-- ── Lock down the tables ─────────────────────────────────────────────────────
-- All app DB access goes through the service-role key in server routes, which
-- BYPASSES row-level security. Enabling RLS with NO policies means the public
-- anon key (shipped to the browser) gets zero table access via the REST API —
-- it can only do auth. Without this, anyone with the anon key could read
-- vote_history or rewrite questions/vote counts directly. Required.
alter table daily_questions    enable row level security;
alter table category_questions enable row level security;
alter table vote_history       enable row level security;
alter table profiles           enable row level security;
