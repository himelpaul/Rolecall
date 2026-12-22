import { useState } from 'react'
import { listOf } from '../lib/roles'

export default function Compose({ roles, users, onSend }) {
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [picked, setPicked] = useState([]) // role ids; empty means everyone
  const [state, setState] = useState('idle') // idle, sending, sent, failed
  const [reached, setReached] = useState('')

  const toEveryone = picked.length === 0
  const receivers = toEveryone ? users : users.filter((user) => picked.includes(user.role.id))
  const count = receivers.length === 1 ? receivers[0].name : `${receivers.length} people`

  function toggle(id) {
    setPicked((now) => (now.includes(id) ? now.filter((other) => other !== id) : [...now, id]))
  }

  async function submit(event) {
    event.preventDefault()
    if (state === 'sending') return
    setState('sending')
    try {
      await onSend({ title, message, target: toEveryone ? 'all' : 'roles', role_ids: picked })
      setReached(toEveryone ? 'everyone' : listOf(receivers.map((user) => user.name)))
      setTitle('')
      setMessage('')
      setPicked([])
      setState('sent')
    } catch {
      setState('failed')
    }
  }

  return (
    <form onSubmit={submit} aria-labelledby="compose" className="card">
      <h2 id="compose" className="text-lg">
        New notice
      </h2>

      <label htmlFor="title" className="mt-5 block text-sm font-medium">
        Title
      </label>
      <input
        id="title"
        className="field mt-1.5"
        required
        pattern=".*\S.*"
        title="Write a title"
        maxLength={120}
        autoComplete="off"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />

      <label htmlFor="message" className="mt-4 block text-sm font-medium">
        Message
      </label>
      <textarea
        id="message"
        className="field mt-1.5 block resize-y"
        required
        rows={4}
        maxLength={2000}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
      />

      <fieldset className="mt-4">
        <legend className="text-sm font-medium">Send to</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          <Choice checked={toEveryone} onChange={() => setPicked([])}>
            Everyone
          </Choice>
          {roles.map((role) => (
            <Choice key={role.id} checked={picked.includes(role.id)} onChange={() => toggle(role.id)}>
              {role.name}
            </Choice>
          ))}
        </div>
      </fieldset>

      <button
        className="mt-6 w-full rounded-inner bg-ink py-3 font-semibold text-paper transition-colors hover:bg-ink-2 disabled:opacity-60"
        disabled={state === 'sending' || receivers.length === 0}
      >
        {state === 'sending' ? 'Sending' : `Send to ${count}`}
      </button>
      <div role="status">
        {state === 'sent' && (
          <p className="mt-3 rounded-inner bg-good-soft px-4 py-3 text-sm text-good">Sent to {reached}.</p>
        )}
        {state === 'failed' && (
          <p className="mt-3 rounded-inner bg-alarm-soft px-4 py-3 text-sm text-alarm">
            Not sent. Check that the server is running, then send it again.
          </p>
        )}
      </div>
    </form>
  )
}

function Choice({ checked, onChange, children }) {
  return (
    <label
      className={`pill cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${checked ? 'pill-on' : ''}`}
    >
      <input type="checkbox" className="sr-only" checked={checked} onChange={onChange} />
      {children}
    </label>
  )
}
