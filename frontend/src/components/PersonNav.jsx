import RoleMark from './RoleMark'

/** Real links, so a person can be opened in a second window. */
export default function PersonNav({ users, current, onPick }) {
  function pick(event, user) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    onPick(user)
  }

  return (
    <nav aria-label="View as" className="flex flex-wrap gap-x-5 gap-y-1">
      {users.map((user) => {
        const isCurrent = user.id === current.id
        return (
          <a
            key={user.id}
            href={`?as=${user.id}`}
            title={user.role.name}
            onClick={(event) => pick(event, user)}
            aria-current={isCurrent ? 'page' : undefined}
            className={`flex items-center gap-1.5 border-b-2 py-1 transition-colors ${
              isCurrent ? 'border-ink font-semibold' : 'border-transparent text-ink-soft hover:text-ink'
            }`}
          >
            <RoleMark role={user.role} />
            {user.name}
            {user.unread > 0 && (
              <span className="text-sm tabular-nums">
                {user.unread}
                <span className="sr-only"> unread</span>
              </span>
            )}
          </a>
        )
      })}
    </nav>
  )
}
