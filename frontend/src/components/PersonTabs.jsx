import { paper } from '../lib/roles'

/** Folder tabs. Real links, so a person can be opened in a second window. */
export default function PersonTabs({ users, current, onPick }) {
  function pick(event, user) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
    event.preventDefault()
    onPick(user)
  }

  return (
    <nav aria-label="View as" className="flex items-end gap-1 overflow-x-auto pt-1 sm:gap-1.5">
      {users.map((user) => {
        const isCurrent = user.id === current.id
        return (
          <a
            key={user.id}
            href={`?as=${user.id}`}
            onClick={(event) => pick(event, user)}
            aria-current={isCurrent ? 'page' : undefined}
            className={`${paper(user.role.name)} relative flex-auto rounded-t-md px-1.5 text-center outline-offset-[-3px] transition-[padding] sm:max-w-44 sm:px-4 sm:text-left ${
              isCurrent ? 'pb-4 pt-3 sm:pb-3' : 'pb-2.5 pt-2 hover:pb-3.5 sm:pb-1.5 sm:hover:pb-2.5'
            }`}
          >
            <span className={`block text-sm sm:text-base ${isCurrent ? 'font-bold' : 'font-medium'}`}>
              {user.name}
            </span>
            <span className="hidden text-sm sm:block">{user.role.name}</span>
            {/* On a phone the count takes the role's place under the name. */}
            <span className="mt-1 block h-4 sm:absolute sm:right-2.5 sm:top-2.5 sm:mt-0 sm:h-5">
              {user.unread > 0 && (
                <span className="inline-block min-w-4 rounded-sm bg-ink px-1 text-center text-xs font-semibold leading-4 text-white sm:min-w-5 sm:text-sm sm:leading-5">
                  {user.unread}
                  <span className="sr-only"> unread</span>
                </span>
              )}
            </span>
          </a>
        )
      })}
    </nav>
  )
}
