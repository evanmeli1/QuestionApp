'use client'

/**
 * Resolves the current voter id. Anonymous by default: a stable device uuid kept in
 * localStorage. When a user logs in, an override (`user:<auth uid>`) is stored and
 * takes precedence so progress + no-repeats follow the account across devices.
 */

const DEVICE_KEY = 'wyr:device'
const OVERRIDE_KEY = 'wyr:voter'
const CHANGE_EVENT = 'wyr:voter-changed'

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

/** Get-or-create the anonymous device id. */
export function getDeviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_KEY)
    if (!id) {
      id = uuid()
      localStorage.setItem(DEVICE_KEY, id)
    }
    return id
  } catch {
    return uuid()
  }
}

/** The voter id to send with vote / next requests (account override, else device). */
export function getVoterId(): string {
  try {
    const override = localStorage.getItem(OVERRIDE_KEY)
    if (override) return override
  } catch {}
  return getDeviceId()
}

/** Switch the active voter to a logged-in account. */
export function setVoterOverride(userId: string) {
  try {
    localStorage.setItem(OVERRIDE_KEY, `user:${userId}`)
  } catch {}
  notifyVoterChange()
}

/** Revert to the anonymous device id (on sign-out). */
export function clearVoterOverride() {
  try {
    localStorage.removeItem(OVERRIDE_KEY)
  } catch {}
  notifyVoterChange()
}

function notifyVoterChange() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(CHANGE_EVENT))
}

/** Subscribe to voter-id changes (login/logout). Returns an unsubscribe fn. */
export function onVoterChange(cb: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  window.addEventListener(CHANGE_EVENT, cb)
  return () => window.removeEventListener(CHANGE_EVENT, cb)
}
