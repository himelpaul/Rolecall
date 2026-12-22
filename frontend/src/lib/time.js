import { useEffect, useState } from 'react'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export function ago(iso, now) {
  const age = now - new Date(iso)
  if (age < MINUTE) return 'just now'
  if (age < HOUR) return `${Math.floor(age / MINUTE)} min ago`
  if (age < DAY) {
    const hours = Math.floor(age / HOUR)
    return hours === 1 ? '1 hour ago' : `${hours} hours ago`
  }
  if (age < 7 * DAY) {
    const days = Math.floor(age / DAY)
    return days === 1 ? 'yesterday' : `${days} days ago`
  }
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

export const exact = (iso) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

/** True for a few seconds, so only new notices slide in, not the whole list. */
export const justSent = (item, now) => now - new Date(item.created_at) < 4000

/** The current time, refreshed so "2 min ago" stays true on an open page. */
export function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 20_000)
    return () => clearInterval(timer)
  }, [])
  // An event that just arrived can be newer than the last tick.
  return Math.max(now, Date.now())
}
