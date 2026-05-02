import { createHmac } from 'crypto'

let _salt: string | null = null

function getSalt(): string {
  if (_salt) return _salt

  const salt = process.env.IP_HASH_SALT
  if (!salt || salt.length < 16) {
    throw new Error('IP_HASH_SALT env var is missing or too short (min 16 chars). Set it before deploying.')
  }

  _salt = salt
  return _salt
}

/** HMAC-SHA256 is stronger than SHA256(ip+salt): the salt is a proper key, not just a prefix. */
export function hashIP(ip: string): string {
  return createHmac('sha256', getSalt()).update(ip).digest('hex')
}
