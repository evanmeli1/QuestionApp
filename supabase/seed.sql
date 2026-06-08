-- Would You Rather — starter question bank (runs at $0; grow later with scripts/generate.ts)
-- Apply after schema.sql. Re-running duplicates rows, so run once on a fresh DB.

-- ── Daily set for today (10 broad, shareable questions) ──────────────────────
insert into daily_questions (option_a, option_b, category, day, position) values
  ('Be able to fly', 'Be invisible', 'Random', current_date, 0),
  ('Always be 10 minutes late', 'Always be 20 minutes early', 'Life', current_date, 1),
  ('Have unlimited money', 'Have unlimited time', 'Money', current_date, 2),
  ('Never use social media again', 'Never watch another show or movie', 'Tech', current_date, 3),
  ('Know how you die', 'Know when you die', 'Spicy', current_date, 4),
  ('Fight 100 duck-sized horses', 'Fight 1 horse-sized duck', 'Funny', current_date, 5),
  ('Always say what you think', 'Never speak again', 'Spicy', current_date, 6),
  ('Have a rewind button for your life', 'Have a pause button', 'Life', current_date, 7),
  ('Only eat your favorite food forever', 'Never eat it again but eat anything else', 'Food', current_date, 8),
  ('Be famous and broke', 'Be rich and unknown', 'Money', current_date, 9);

-- ── Free-play bank by category ───────────────────────────────────────────────
insert into category_questions (option_a, option_b, category) values
  -- Spicy / hot takes
  ('Read your partner''s texts', 'Let them read yours', 'Spicy'),
  ('Lose all your photos', 'Lose all your contacts', 'Spicy'),
  ('Always have to tell the truth', 'Always have to lie', 'Spicy'),
  ('Know everyone''s secrets', 'Have everyone know yours', 'Spicy'),
  ('Be hated by everyone you know', 'Be loved by everyone you''ll never meet', 'Spicy'),
  ('Find out the afterlife is real but boring', 'Find out there''s nothing', 'Spicy'),

  -- Funny
  ('Sound like a kazoo whenever you laugh', 'Sneeze glitter forever', 'Funny'),
  ('Have permanent bedhead', 'Have permanent crumbs on your face', 'Funny'),
  ('Only be able to whisper', 'Only be able to shout', 'Funny'),
  ('Have hands for feet', 'Have feet for hands', 'Funny'),
  ('Always have to skip instead of walk', 'Always have to do jazz hands when you talk', 'Funny'),
  ('Fart loudly every time you lie', 'Burp every time you''re happy', 'Funny'),

  -- Life
  ('Restart your career from scratch', 'Stay in your current job forever', 'Life'),
  ('Live in a big city', 'Live in the countryside', 'Life'),
  ('Have a small circle of close friends', 'Have a huge circle of acquaintances', 'Life'),
  ('Work your dream job for low pay', 'Work a boring job for high pay', 'Life'),
  ('Be remembered for one great thing', 'Be quietly happy and forgotten', 'Life'),
  ('Always travel', 'Always have a stable home', 'Life'),

  -- Tech
  ('Give up your smartphone for a year', 'Give up coffee for a year', 'Tech'),
  ('Have everything you say recorded', 'Have everywhere you go tracked', 'Tech'),
  ('Use only Apple forever', 'Use only Android forever', 'Tech'),
  ('Let AI run your finances', 'Let AI run your dating life', 'Tech'),
  ('Lose internet for a month', 'Lose hot water for a month', 'Tech'),
  ('Have a self-driving car', 'Have a personal robot assistant', 'Tech'),

  -- Money
  ('Get $1M now', 'Get $5K every month for life', 'Money'),
  ('Never pay rent again', 'Never pay for food again', 'Money'),
  ('Win the lottery but no one can know', 'Win half as much publicly', 'Money'),
  ('Inherit a business', 'Build your own from zero', 'Money'),
  ('Always fly first class', 'Always stay in 5-star hotels', 'Money'),
  ('Be debt-free forever', 'Have $100K cash but keep your debts', 'Money'),

  -- Love
  ('Marry your soulmate and be poor', 'Marry someone fine and be rich', 'Love'),
  ('Have one great love that ends', 'Have a comfortable love that lasts', 'Love'),
  ('Know your partner''s every thought', 'Keep all your own thoughts private', 'Love'),
  ('Date someone hilarious', 'Date someone gorgeous', 'Love'),
  ('Forget your first love completely', 'Never be able to move on from them', 'Love'),
  ('Have a long-distance relationship that works', 'Settle for someone nearby', 'Love'),

  -- Food
  ('Never eat pizza again', 'Never eat chocolate again', 'Food'),
  ('Only eat sweet foods', 'Only eat savory foods', 'Food'),
  ('Have a personal chef', 'Have a free meal anywhere, anytime', 'Food'),
  ('Give up cheese', 'Give up bread', 'Food'),
  ('Always have slightly cold food', 'Always have slightly too-hot food', 'Food'),
  ('Eat the best meal of your life once', 'Eat pretty good meals every day', 'Food'),

  -- Random
  ('Speak every language', 'Play every instrument', 'Random'),
  ('Teleport anywhere', 'Time travel to any year', 'Random'),
  ('Be the funniest person alive', 'Be the smartest person alive', 'Random'),
  ('Live without music', 'Live without movies', 'Random'),
  ('Have a dragon', 'Have a unicorn', 'Random'),
  ('Always know what time it is', 'Always know which direction is north', 'Random');
