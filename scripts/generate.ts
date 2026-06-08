/**
 * Offline bulk question generator for Would You Rather.
 *
 * Generates controversial/funny WYR questions with Claude Haiku and inserts them
 * into the database. The app NEVER generates at runtime — this keeps everyone
 * voting on the same questions so the percentages are real.
 *
 * Usage:
 *   npm run generate                 # ~20 questions for every category
 *   npm run generate -- Spicy 40     # 40 questions for the Spicy category
 *
 * Requires ANTHROPIC_API_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 * (loaded from .env.local).
 */
import 'dotenv/config'
import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@supabase/supabase-js'
import { CATEGORIES, type Category } from '../lib/validate'

const MODEL = 'claude-haiku-4-5'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
const db = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const TONE: Record<Category, string> = {
  Spicy: 'edgy, controversial dilemmas that spark debate; nothing offensive or hateful',
  Funny: 'absurd, silly, laugh-out-loud trade-offs',
  Life: 'relatable everyday life and lifestyle trade-offs',
  Tech: 'technology, internet, and gadget dilemmas',
  Money: 'money, wealth, and spending trade-offs',
  Love: 'dating, relationships, and romance dilemmas',
  Food: 'food and eating trade-offs',
  Random: 'wild, imaginative, anything-goes hypotheticals',
}

async function generate(category: Category, count: number) {
  const prompt = `Generate ${count} "Would You Rather" questions for the "${category}" category.
Tone: ${TONE[category]}.
Each question is a binary either/or: two short, punchy options (max ~60 chars each) that are roughly balanced so people genuinely disagree.
Do NOT include the words "Would you rather" — just the two raw options.
Make them distinct from each other. Avoid anything hateful, sexual, or that targets real people.

Respond with ONLY a JSON array, no prose, no code fences, in exactly this shape:
[{"option_a": "...", "option_b": "..."}]`

  const res = await anthropic.messages.create({
    model: MODEL,
    max_tokens: 4000,
    messages: [{ role: 'user', content: prompt }],
  })

  const textBlock = res.content.find((b) => b.type === 'text')
  if (!textBlock || textBlock.type !== 'text') throw new Error('No text in response')

  // Strip any accidental code fences and isolate the JSON array.
  const raw = textBlock.text.replace(/```(?:json)?/gi, '').trim()
  const start = raw.indexOf('[')
  const end = raw.lastIndexOf(']')
  if (start === -1 || end === -1) throw new Error(`Unexpected response: ${raw.slice(0, 120)}`)
  return JSON.parse(raw.slice(start, end + 1)) as Array<{ option_a: string; option_b: string }>
}

async function insertDeduped(category: Category, rows: Array<{ option_a: string; option_b: string }>) {
  const { data: existing } = await db
    .from('category_questions')
    .select('option_a, option_b')
    .eq('category', category)

  const seen = new Set((existing ?? []).map((r) => `${r.option_a}|||${r.option_b}`.toLowerCase()))
  const fresh: Array<{ option_a: string; option_b: string; category: string }> = []

  for (const q of rows) {
    const a = q.option_a?.trim()
    const b = q.option_b?.trim()
    if (!a || !b || a.length > 80 || b.length > 80) continue // DB enforces 1..80
    const key = `${a}|||${b}`.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    fresh.push({ option_a: a, option_b: b, category })
  }

  if (fresh.length === 0) return 0
  const { error } = await db.from('category_questions').insert(fresh)
  if (error) throw error
  return fresh.length
}

async function main() {
  const [argCat, argCount] = process.argv.slice(2)
  const count = argCount ? parseInt(argCount, 10) : 20
  const cats: readonly Category[] = argCat ? [argCat as Category] : CATEGORIES

  if (argCat && !CATEGORIES.includes(argCat as Category)) {
    console.error(`Unknown category "${argCat}". Valid: ${CATEGORIES.join(', ')}`)
    process.exit(1)
  }

  for (const cat of cats) {
    process.stdout.write(`Generating ${count} for ${cat}… `)
    try {
      const rows = await generate(cat, count)
      const inserted = await insertDeduped(cat, rows)
      console.log(`inserted ${inserted} (${rows.length - inserted} dupes skipped)`)
    } catch (err) {
      console.log('FAILED')
      console.error(err)
    }
  }
  console.log('Done.')
}

main()
