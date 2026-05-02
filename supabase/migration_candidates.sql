-- Run this in Supabase SQL Editor after the initial schema.sql

-- 1. Allow 'candidate' as a valid question status
ALTER TABLE questions DROP CONSTRAINT IF EXISTS questions_status_check;
ALTER TABLE questions ADD CONSTRAINT questions_status_check
  CHECK (status IN ('pending', 'candidate', 'active', 'archived'));

-- 2. Update RLS so public can read candidate questions (needed for CandidatePicker)
DROP POLICY IF EXISTS "Public can read active and archived questions" ON questions;
CREATE POLICY "Public can read questions"
  ON questions FOR SELECT
  USING (status IN ('active', 'archived', 'candidate'));

-- 3. Candidate votes table (one row per IP per candidate question)
CREATE TABLE candidate_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid REFERENCES questions(id) ON DELETE CASCADE,
  ip_hash text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(question_id, ip_hash)
);

ALTER TABLE candidate_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can vote on candidates"
  ON candidate_votes FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can read candidate votes"
  ON candidate_votes FOR SELECT
  USING (true);

-- 4. Enable Realtime on candidate_votes so the picker updates live
ALTER PUBLICATION supabase_realtime ADD TABLE candidate_votes;

-- 5. Replace the cron job with the new version that handles candidates
SELECT cron.unschedule('rotate-question');
SELECT cron.schedule(
  'rotate-question',
  '0 0 * * *',
  $$
    -- Archive today's active question
    UPDATE questions SET status = 'archived' WHERE status = 'active';

    -- Promote winning candidate (most votes, oldest question breaks ties)
    UPDATE questions SET status = 'active', goes_live_at = now()
    WHERE id = (
      SELECT q.id FROM questions q
      LEFT JOIN candidate_votes cv ON cv.question_id = q.id
      WHERE q.status = 'candidate'
      GROUP BY q.id
      ORDER BY COUNT(cv.id) DESC, q.created_at ASC
      LIMIT 1
    );

    -- Return losing candidates back to the pending pool
    UPDATE questions SET status = 'pending' WHERE status = 'candidate';

    -- Pick the next 3 pending questions as candidates
    UPDATE questions SET status = 'candidate'
    WHERE id IN (
      SELECT id FROM questions WHERE status = 'pending'
      ORDER BY created_at ASC LIMIT 3
    );
  $$
);

-- 6. Bootstrap: immediately pick 3 candidates from your pending pool
UPDATE questions SET status = 'candidate'
WHERE id IN (
  SELECT id FROM questions WHERE status = 'pending'
  ORDER BY created_at ASC LIMIT 3
);
