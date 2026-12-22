/** Real links, so a person can be opened in a second window. */
export default function PersonNav({ users, current, onPick }) {
  function pick(event, user) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    onPick(user)
  }

  return (
    <nav
      aria-label="View as"
      className="grid w-full grid-cols-3 rounded-2xl border border-line bg-paper p-[3px] sm:flex sm:w-auto sm:rounded-full"
    >
      {users.map((user) => {
        const isCurrent = user.id === current.id
        return (
          <a
            key={user.id}
            href={`?as=${user.id}`}
            title={user.role.name}
            onClick={(event) => pick(event, user)}
            aria-current={isCurrent ? 'page' : undefined}
            className={`flex items-center justify-center gap-1.5 rounded-[13px] px-3.5 py-1.5 text-sm font-semibold transition-colors sm:rounded-full ${
              isCurrent ? 'bg-ink text-paper' : 'text-[#56625d] hover:text-ink'
            }`}
          >
            {user.name}
            {user.unread > 0 && (
              <span className={`tabular-nums ${isCurrent ? 'text-[#f5bd55]' : 'text-[#8a5a00]'}`}>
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
