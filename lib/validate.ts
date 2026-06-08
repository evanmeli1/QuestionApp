export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Free-play categories. Keep in sync with seed data and the AI generation script. */
export const CATEGORIES = ['Spicy', 'Funny', 'Life', 'Tech', 'Money', 'Love', 'Food', 'Random'] as const
export type Category = (typeof CATEGORIES)[number]

const CATEGORY_SET = new Set<string>(CATEGORIES)

export function isValidUUID(s: unknown): s is string {
  return typeof s === 'string' && UUID_RE.test(s)
}

export function isValidChoice(s: unknown): s is 'a' | 'b' {
  return s === 'a' || s === 'b'
}

export function isValidSource(s: unknown): s is 'daily' | 'category' {
  return s === 'daily' || s === 'category'
}

export function isValidCategory(s: unknown): s is Category {
  return typeof s === 'string' && CATEGORY_SET.has(s)
}

/** Strip null bytes and collapse runs of whitespace. Does NOT do HTML escaping — that's the renderer's job. */
export function sanitizeText(raw: string): string {
  return raw
    .replace(/\0/g, '')
    .replace(/[\r\n]{3,}/g, '\n\n')
    .trim()
}

export function assertContentTypeJson(contentType: string | null): boolean {
  return contentType !== null && contentType.includes('application/json')
}
