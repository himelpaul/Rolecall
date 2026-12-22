import { useCallback, useEffect, useState } from 'react'
import * as api from './lib/api'
import { paper } from './lib/roles'
import { useLive } from './lib/useLive'
import Compose from './components/Compose'
import Inbox from './components/Inbox'
import PersonTabs from './components/PersonTabs'
import SentList from './components/SentList'

const idFromUrl = () => Number(new URLSearchParams(location.search).get('as'))

export default function App() {
  const [users, setUsers] = useState([])
  const [roles, setRoles] = useState([])
  const [currentId, setCurrentId] = useState(idFromUrl)
  const [failed, setFailed] = useState(false)

  const loadPeople = useCallback(async () => {
    try {
      const [people, allRoles] = await Promise.all([api.getUsers(), api.getRoles()])
      setUsers(people)
      setRoles(allRoles)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    loadPeople()
  }, [loadPeople])

  useEffect(() => {
    const onBack = () => setCurrentId(idFromUrl())
    addEventListener('popstate', onBack)
    return () => removeEventListener('popstate', onBack)
  }, [])

  const current = users.find((user) => user.id === currentId) ?? users[0]

  useEffect(() => {
    if (current) document.title = `${current.unread ? `(${current.unread}) ` : ''}${current.name} - Rolecall`
  }, [current])

  function pick(user) {
    history.pushState(null, '', `?as=${user.id}`)
    setCurrentId(user.id)
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="mx-auto w-full max-w-6xl px-4 pt-5 sm:px-8 sm:pt-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 sm:mb-7">
          <h1 className="flex items-center gap-2.5 text-3xl font-bold tracking-tight">
            <img src="/favicon.svg" alt="" className="h-9 w-9" />
            Rolecall
          </h1>
          {current && <p>Pick a person to see what they see.</p>}
        </div>
        {current && <PersonTabs users={users} current={current} onPick={pick} />}
      </header>

      {current ? (
        <Tray key={current.id} person={current} users={users} roles={roles} refreshPeople={loadPeople} />
      ) : (
        failed && <ServerDown onRetry={loadPeople} />
      )}
    </div>
  )
}

/** Everything one person sees, on their role's colour. */
function Tray({ person, users, roles, refreshPeople }) {
  const isAdmin = person.role.name === 'Admin'
  const [inbox, setInbox] = useState(null)
  const [sent, setSent] = useState(isAdmin ? null : [])
  const [view, setView] = useState(isAdmin ? 'sent' : 'inbox')
  const [problem, setProblem] = useState('')

  const load = useCallback(async () => {
    try {
      const [mine, all] = await Promise.all([
        api.getInbox(person.id),
        isAdmin ? api.getSent(person.id) : [],
      ])
      setInbox(mine)
      setSent(all)
      setProblem('')
    } catch {
      setProblem('Could not load notices. Check that the server is running, then reload the page.')
    }
  }, [person.id, isAdmin])

  useEffect(() => {
    load()
  }, [load])

  const refresh = () => {
    load()
    refreshPeople()
  }

  const connected = useLive(
    person.id,
    (event) => {
      if (event.type === 'notification') setInbox((items) => withNew(items, event.data))
      if (event.type === 'sent') setSent((items) => withNew(items, event.data))
      if (event.type === 'reads') load()
      refreshPeople()
    },
    refresh,
  )

  async function change(action) {
    try {
      await action()
      refresh()
    } catch {
      setProblem('That change was not saved. Check that the server is running, then try again.')
    }
  }

  async function send(notice) {
    const created = await api.send(person.id, notice)
    setSent((items) => withNew(items, created))
    setView('sent')
    refreshPeople()
  }

  const ready = inbox && sent
  const unread = inbox?.filter((item) => !item.read_at).length ?? 0

  const inboxList = ready && (
    <Inbox
      items={inbox}
      onMark={(item) => change(() => api.markRead(person.id, item.id, !item.read_at))}
      onMarkAll={() => change(() => api.markAllRead(person.id))}
    />
  )

  return (
    <main className={`${paper(person.role.name)} flex-1`}>
      <div className="mx-auto max-w-6xl px-4 py-7 sm:px-8 sm:py-10">
        {(problem || !connected) && (
          <p role="alert" className="mb-6 border border-ink bg-white px-4 py-3 font-medium">
            {problem || 'Connection lost. Reconnecting, and anything you missed will load then.'}
          </p>
        )}

        {isAdmin ? (
          <div className="grid items-start gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <Compose roles={roles} users={users} onSend={send} />
            <section>
              <div className="mb-4 flex gap-6 text-2xl font-bold">
                <ViewButton on={view === 'sent'} onClick={() => setView('sent')}>
                  Sent notices
                </ViewButton>
                <ViewButton on={view === 'inbox'} onClick={() => setView('inbox')}>
                  My inbox{unread > 0 && ` (${unread})`}
                </ViewButton>
              </div>
              {view === 'sent' ? ready && <SentList items={sent} /> : inboxList}
            </section>
          </div>
        ) : (
          <section className="mx-auto max-w-3xl">
            <h2 className="mb-4 text-2xl font-bold" aria-live="polite">
              {ready && (unread ? `${unread} unread for ${person.name}` : `Nothing unread for ${person.name}`)}
            </h2>
            {inboxList}
          </section>
        )}
      </div>
    </main>
  )
}

function ViewButton({ on, onClick, children }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`border-b-[3px] pb-0.5 ${on ? 'border-ink' : 'border-transparent text-ink-soft hover:text-ink'}`}
    >
      {children}
    </button>
  )
}

function ServerDown({ onRetry }) {
  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-8">
      <h2 className="text-2xl font-bold">The server is not answering</h2>
      <p className="mb-5 mt-2">Start the backend on port 8000, then try again.</p>
      <button type="button" className="button" onClick={onRetry}>
        Try again
      </button>
    </main>
  )
}

/** Adds an item at the top unless it is already there. */
function withNew(items, item) {
  if (!items || items.some((other) => other.id === item.id)) return items
  return [item, ...items]
}
