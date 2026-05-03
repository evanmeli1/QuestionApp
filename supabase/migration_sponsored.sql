-- Run this in the Supabase SQL editor

-- Add missing columns to questions
ALTER TABLE questions
  ADD COLUMN IF NOT EXISTS option_c text,
  ADD COLUMN IF NOT EXISTS option_d text,
  ADD COLUMN IF NOT EXISTS is_sponsored boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS sponsor_name text,
  ADD COLUMN IF NOT EXISTS active_at timestamptz,
  ADD COLUMN IF NOT EXISTS expires_at timestamptz;

-- Extend questions status to include 'bonus'
ALTER TABLE questions DROP CONSTRAINT IF EXISTS questions_status_check;
ALTER TABLE questions ADD CONSTRAINT questions_status_check
  CHECK (status IN ('pending', 'active', 'archived', 'bonus'));

-- Extend votes choice to support options c and d
ALTER TABLE votes DROP CONSTRAINT IF EXISTS votes_choice_check;
ALTER TABLE votes ADD CONSTRAINT votes_choice_check
  CHECK (choice IN ('a', 'b', 'c', 'd'));

-- Update RLS so bonus questions are publicly readable
DROP POLICY IF EXISTS "Public can read active and archived questions" ON questions;
CREATE POLICY "Public can read active archived and bonus questions"
  ON questions FOR SELECT
  USING (status IN ('active', 'archived', 'bonus'));

-- Sponsored submissions table
CREATE TABLE IF NOT EXISTS sponsored_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text text NOT NULL,
  option_a text NOT NULL,
  option_b text NOT NULL,
  option_c text,
  option_d text,
  category text,
  sponsor_name text,
  slot text NOT NULL DEFAULT 'bonus' CHECK (slot IN ('main', 'bonus')),
  duration_hours int DEFAULT 24,
  amount_paid int NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  go_live_date date,
  stripe_session_id text UNIQUE,
  stripe_payment_intent text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE sponsored_submissions ENABLE ROW LEVEL SECURITY;
-- No public access — service role only
