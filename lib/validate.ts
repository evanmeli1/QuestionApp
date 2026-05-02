export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const ALLOWED_CATEGORIES = new Set([
  'Politics', 'Sports', 'Tech', 'Money', 'Society', 'Ethics', 'Relationships', 'Pop Culture', 'Other',
])

export function isValidUUID(s: unknown): s is string {
  return typeof s === 'string' && UUID_RE.test(s)
}

export function isValidChoice(s: unknown): s is 'a' | 'b' | 'c' | 'd' {
  return s === 'a' || s === 'b' || s === 'c' || s === 'd'
}

export function isValidCategory(s: unknown): boolean {
  return s === '' || s === null || s === undefined || (typeof s === 'string' && ALLOWED_CATEGORIES.has(s))
}

/** Strip null bytes and collapse runs of whitespace. Does NOT do HTML escaping — that's the renderer's job. */
export function sanitizeText(raw: string): string {
  return raw
    .replace(/\0/g, '')           // null bytes
    .replace(/[\r\n]{3,}/g, '\n\n') // collapse excessive newlines
    .trim()
}

export function assertContentTypeJson(contentType: string | null): boolean {
  return contentType !== null && contentType.includes('application/json')
}
