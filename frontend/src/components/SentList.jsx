import { audience } from '../lib/roles'
import { ago, exact, justSent, useNow } from '../lib/time'

/** Sent notices. Each person signs next to their name when they read it. */
export default function SentList({ items }) {
  const now = useNow()

  if (items.length === 0) {
    return <p className="py-6 text-muted">Nothing sent yet. Your first notice will show up here.</p>
  }

  return (
    <ul className="rows">
      {items.map((item) => {
        const read = item.recipients.filter((copy) => copy.read_at).length
        return (
          <li key={item.id} className={`${justSent(item, now) ? 'arrive' : ''} p-4 sm:px-5`}>
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-semibold leading-snug [overflow-wrap:anywhere]">{item.title}</h3>
              <p
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                  read === item.recipients.length ? 'bg-good-soft text-good' : 'bg-paper text-ink-2'
                }`}
              >
                {read} of {item.recipients.length} read
              </p>
            </div>
            <p className="mt-0.5 text-sm text-muted">
              To {audience(item)},{' '}
              <time dateTime={item.created_at} title={exact(item.created_at)}>
                {ago(item.created_at, now)}
              </time>
            </p>
            <ul className="mt-2 grid grid-cols-2 gap-x-6 sm:grid-cols-3">
              {item.recipients.map(({ user, read_at }) => (
                <li
                  key={user.id}
                  title={read_at ? `Read ${exact(read_at)}` : 'Not read yet'}
                  className="flex h-10 items-end justify-between gap-2 border-b border-line pb-1"
                >
                  <span className="text-sm leading-none text-ink-2">{user.name}</span>
                  {read_at ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="signature font-pen text-[1.7rem] text-good leading-[0.7]"
                      >
                        {user.name}
                      </span>
                      <span className="sr-only">has read it</span>
                    </>
                  ) : (
                    <span className="sr-only">has not read it</span>
                  )}
                </li>
              ))}
            </ul>
          </li>
        )
      })}
    </ul>
  )
}
