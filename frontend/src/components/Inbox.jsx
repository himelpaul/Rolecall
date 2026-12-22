import { useState } from 'react'
import { audience } from '../lib/roles'
import { ago, exact, justSent, useNow } from '../lib/time'

export default function Inbox({ items, onMark, onMarkAll }) {
  const [search, setSearch] = useState('')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const now = useNow()

  const unread = items.filter((item) => !item.read_at).length
  const words = search.trim().toLowerCase()
  const shown = items.filter(
    (item) =>
      (!unreadOnly || !item.read_at) &&
      (!words || `${item.title} ${item.message} ${item.sender}`.toLowerCase().includes(words)),
  )

  if (items.length === 0) {
    return <p className="py-6 text-muted">No notices yet. New ones appear here as soon as they are sent.</p>
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <input
          type="search"
          aria-label="Search notices"
          placeholder="Search"
          className="field min-w-0 flex-1 basis-40"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4 accent-ink"
            checked={unreadOnly}
            onChange={(event) => setUnreadOnly(event.target.checked)}
          />
          Unread only
        </label>
        <button type="button" className="pill" disabled={unread === 0} onClick={onMarkAll}>
          Mark all as read
        </button>
      </div>

      {shown.length === 0 && (
        <p className="py-6 text-muted">
          {words ? `No notices match "${search.trim()}".` : 'You have read everything.'}
        </p>
      )}

      <ul className="rows">
        {shown.map((item) => (
          <li key={item.id} className={`${justSent(item, now) ? 'arrive' : ''} p-4 sm:px-5`}>
            <h3
              className={`leading-snug [overflow-wrap:anywhere] ${item.read_at ? 'font-medium text-ink-2' : 'font-semibold'}`}
            >
              {item.title}
              {!item.read_at && (
                <span className="ml-2 inline-block h-2 w-2 rounded-full bg-accent align-middle">
                  <span className="sr-only">Unread</span>
                </span>
              )}
            </h3>
            <p className="mt-1 max-w-[62ch] whitespace-pre-line text-ink-2 [overflow-wrap:anywhere]">
              {item.message}
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
              <p className="text-sm text-muted">
                From {item.sender} to {audience(item)},{' '}
                <time dateTime={item.created_at} title={exact(item.created_at)}>
                  {ago(item.created_at, now)}
                </time>
              </p>
              <button type="button" className="pill" onClick={() => onMark(item)}>
                {item.read_at ? 'Mark as unread' : 'Mark as read'}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
