-- Run this in Supabase SQL editor

-- Questions pool
CREATE TABLE questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text text NOT NULL,
  category text,
  option_a text NOT NULL,
  option_b text NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'archived')),
  goes_live_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Votes
CREATE TABLE votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid REFERENCES questions(id) ON DELETE CASCADE,
  choice text NOT NULL CHECK (choice IN ('a', 'b')),
  ip_hash text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE(question_id, ip_hash)
);

-- Community submissions
CREATE TABLE submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text text NOT NULL,
  category text,
  submitted_at timestamptz DEFAULT now(),
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected'))
);

-- Enable Realtime on votes table
ALTER PUBLICATION supabase_realtime ADD TABLE votes;

-- Row Level Security: allow public reads on active/archived questions
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public can read active and archived questions"
  ON questions FOR SELECT
  USING (status IN ('active', 'archived'));

-- Votes: public can insert, service role can do everything
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can vote"
  ON votes FOR INSERT
  WITH CHECK (true);
CREATE POLICY "Anyone can read vote counts"
  ON votes FOR SELECT
  USING (true);

-- Submissions: public can insert
ALTER TABLE submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can submit"
  ON submissions FOR INSERT
  WITH CHECK (true);

-- pg_cron: rotate questions daily at midnight UTC
-- Run this separately after enabling the pg_cron extension in Supabase dashboard
SELECT cron.schedule(
  'rotate-question',
  '0 0 * * *',
  $$
    UPDATE questions SET status = 'archived'
    WHERE status = 'active';

    UPDATE questions SET
      status = 'active',
      goes_live_at = now()
    WHERE id = (
      SELECT id FROM questions
      WHERE status = 'pending'
      ORDER BY created_at ASC
      LIMIT 1
    );
  $$
);
