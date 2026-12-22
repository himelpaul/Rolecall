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
    return <p className="py-10 text-lg">No notices yet. New ones appear here as soon as they are sent.</p>
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <input
          type="search"
          aria-label="Search notices"
          placeholder="Search"
          className="field min-w-0 flex-1 basis-40"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            className="h-4 w-4 accent-ink"
            checked={unreadOnly}
            onChange={(event) => setUnreadOnly(event.target.checked)}
          />
          Unread only
        </label>
        <button type="button" className="link" disabled={unread === 0} onClick={onMarkAll}>
          Mark all as read
        </button>
      </div>

      {shown.length === 0 && (
        <p className="py-8 text-lg">
          {words ? `No notices match "${search.trim()}".` : 'You have read everything.'}
        </p>
      )}

      <ul className="divide-y divide-line border-y border-line">
        {shown.map((item) => (
          <li
            key={item.id}
            className={`${justSent(item, now) ? 'arrive' : ''} py-5 transition-colors duration-300 ${item.read_at ? 'text-ink-soft' : ''}`}
          >
            <h3
              className={`text-lg leading-snug [overflow-wrap:anywhere] ${item.read_at ? 'font-medium' : 'font-bold'}`}
            >
              {item.title}
              {!item.read_at && (
                <span className="ml-2 inline-block h-2 w-2 rounded-full bg-ink align-middle">
                  <span className="sr-only">Unread</span>
                </span>
              )}
            </h3>
            <p className="mt-1 max-w-[65ch] whitespace-pre-line leading-relaxed [overflow-wrap:anywhere]">
              {item.message}
            </p>
            <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
              <p className="text-ink-soft">
                From {item.sender} to {audience(item)},{' '}
                <time dateTime={item.created_at} title={exact(item.created_at)}>
                  {ago(item.created_at, now)}
                </time>
              </p>
              <button type="button" className="link" onClick={() => onMark(item)}>
                {item.read_at ? 'Mark as unread' : 'Mark as read'}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
