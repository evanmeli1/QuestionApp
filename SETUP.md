# DailyPolly — Setup Guide

## 1. Supabase

1. Create a project at supabase.com
2. Go to **SQL Editor** and run `supabase/schema.sql` (everything except the cron job)
3. To enable the daily rotation, go to **Database → Extensions**, enable `pg_cron`, then run the `cron.schedule(...)` block from the schema file
4. Go to **Settings → API** and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`

## 2. Upstash Redis

1. Create a database at upstash.com (free tier)
2. Copy the **REST URL** → `UPSTASH_REDIS_REST_URL`
3. Copy the **REST Token** → `UPSTASH_REDIS_REST_TOKEN`

## 3. .env.local

Fill in all values in `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

UPSTASH_REDIS_REST_URL=https://xxx.upstash.io
UPSTASH_REDIS_REST_TOKEN=xxx

IP_HASH_SALT=some-long-random-string-change-this
ADMIN_PASSWORD=your-secret-admin-password
```

## 4. Run locally

```bash
npm run dev
```

## 5. Add your first question

Go to `/admin`, log in, then use the **Add question** tab.

To manually set a question as active (before pg_cron kicks in):
```sql
UPDATE questions SET status = 'active', goes_live_at = now()
WHERE id = 'your-question-id';
```

## 6. Deploy to Vercel

```bash
npx vercel
```

Add all env vars in the Vercel dashboard under **Settings → Environment Variables**.

## Tip: Pre-load questions

Add 60+ questions via the admin before launch so the cron job has runway for 2+ months.
