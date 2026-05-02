-- Run this in Supabase SQL Editor

-- 1. Reset any candidate questions back to pending (no longer used)
UPDATE questions SET status = 'pending' WHERE status = 'candidate';

-- 2. Category votes table — one row per IP per UTC day
CREATE TABLE category_votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  ip_hash text NOT NULL,
  voted_on date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(ip_hash, voted_on)
);

ALTER TABLE category_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit category vote"
  ON category_votes FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Anyone can read category votes"
  ON category_votes FOR SELECT
  USING (true);

-- 3. Replace cron job — now uses category votes to pick tomorrow's question
SELECT cron.unschedule('rotate-question');
SELECT cron.schedule(
  'rotate-question',
  '0 0 * * *',
  $$
    UPDATE questions SET status = 'archived' WHERE status = 'active';

    UPDATE questions SET status = 'active', goes_live_at = now()
    WHERE id = COALESCE(
      (
        SELECT q.id FROM questions q
        WHERE q.status = 'pending'
          AND q.category = (
            SELECT category FROM category_votes
            WHERE voted_on = CURRENT_DATE - 1
            GROUP BY category
            ORDER BY COUNT(*) DESC
            LIMIT 1
          )
        ORDER BY q.created_at ASC
        LIMIT 1
      ),
      (SELECT id FROM questions WHERE status = 'pending' ORDER BY created_at ASC LIMIT 1)
    );
  $$
);
