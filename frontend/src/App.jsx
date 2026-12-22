import { useCallback, useEffect, useState } from 'react'
import api, { IS_DEMO } from './lib/api'
import { useLive } from './lib/useLive'
import Compose from './components/Compose'
import Inbox from './components/Inbox'
import PersonNav from './components/PersonNav'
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
    <>
      <header className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-b border-line bg-white px-4 py-4 sm:px-6">
        <h1 className="text-[21px] font-extrabold">
          Role<span className="text-accent">call</span>
        </h1>
        {current && <PersonNav users={users} current={current} onPick={pick} />}
      </header>

      <main className="mx-auto max-w-[1140px] px-4 py-6 sm:px-6 sm:py-9">
        {current ? (
          <Tray key={current.id} person={current} users={users} roles={roles} refreshPeople={loadPeople} />
        ) : (
          failed && <ServerDown onRetry={loadPeople} />
        )}
      </main>

      {IS_DEMO && (
        <footer className="mx-auto flex max-w-[1140px] flex-wrap items-center gap-x-4 gap-y-2 px-4 pb-10 text-sm text-ink-2 sm:px-6">
          <p>This is a demo. What you send stays in this browser.</p>
          <button type="button" className="pill" onClick={api.startOver}>
            Start over
          </button>
        </footer>
      )}
    </>
  )
}

/** Everything one person sees. */
function Tray({ person, users, roles, refreshPeople }) {
  const isAdmin = person.role.name === 'Admin'
  const [inbox, setInbox] = useState(null)
  const [sent, setSent] = useState(isAdmin ? null : [])
  const [view, setView] = useState(isAdmin ? 'sent' : 'inbox')
  const [problem, setProblem] = useState('')

  const load = useCallback(async () => {
    try {
      const [mine, all] = await Promise.all([api.getInbox(person.id), isAdmin ? api.getSent(person.id) : []])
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
    <>
      {(problem || !connected) && (
        <p role="alert" className="mb-5 rounded-inner bg-alarm-soft px-4 py-3 text-alarm">
          {problem || 'Connection lost. Reconnecting, and anything you missed will load then.'}
        </p>
      )}

      {isAdmin ? (
        <div className="grid items-start gap-[18px] lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-6">
          <Compose roles={roles} users={users} onSend={send} />
          <section className="card">
            <div className="mb-4 flex gap-2">
              <ViewButton on={view === 'sent'} onClick={() => setView('sent')}>
                Sent
              </ViewButton>
              <ViewButton on={view === 'inbox'} onClick={() => setView('inbox')}>
                Inbox{unread > 0 && ` (${unread})`}
              </ViewButton>
            </div>
            {view === 'sent' ? ready && <SentList items={sent} /> : inboxList}
          </section>
        </div>
      ) : (
        <section className="card mx-auto max-w-3xl">
          <h2 className="text-lg" aria-live="polite">
            {ready && (unread ? `${unread} unread for ${person.name}` : `Nothing unread for ${person.name}`)}
          </h2>
          <p className="mb-5 text-sm text-muted">{person.role.name}</p>
          {inboxList}
        </section>
      )}
    </>
  )
}

function ViewButton({ on, onClick, children }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={`pill ${on ? 'pill-on' : ''}`}>
      {children}
    </button>
  )
}

function ServerDown({ onRetry }) {
  return (
    <section className="card mx-auto max-w-xl">
      <h2 className="text-lg">The server is not answering</h2>
      <p className="mb-4 mt-1 text-muted">Start the backend on port 8000, then try again.</p>
      <button type="button" className="pill" onClick={onRetry}>
        Try again
      </button>
    </section>
  )
}

/** Adds an item at the top unless it is already there. */
function withNew(items, item) {
  if (!items || items.some((other) => other.id === item.id)) return items
  return [item, ...items]
}
