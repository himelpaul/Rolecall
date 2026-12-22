import { useState } from 'react'
import { listOf } from '../lib/roles'
import RoleMark from './RoleMark'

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
    <form onSubmit={submit} aria-labelledby="compose">
      <h2 id="compose" className="text-xl font-bold">
        New notice
      </h2>

      <label htmlFor="title" className="mt-5 block font-medium">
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

      <label htmlFor="message" className="mt-4 block font-medium">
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
        <legend className="font-medium">Send to</legend>
        <div className="mt-1.5 grid grid-cols-2 gap-x-6 sm:grid-cols-3">
          <Choice checked={toEveryone} onChange={() => setPicked([])}>
            Everyone
          </Choice>
          {roles.map((role) => (
            <Choice key={role.id} checked={picked.includes(role.id)} onChange={() => toggle(role.id)}>
              {role.name}
              <RoleMark role={role} />
            </Choice>
          ))}
        </div>
      </fieldset>

      <button className="button mt-5" disabled={state === 'sending' || receivers.length === 0}>
        {state === 'sending' ? 'Sending' : `Send to ${count}`}
      </button>
      <p role="status" className="mt-3 min-h-6">
        {state === 'sent' && `Sent to ${reached}.`}
        {state === 'failed' && (
          <span className="font-medium text-[#a3201b]">
            Not sent. Check that the server is running, then send it again.
          </span>
        )}
      </p>
    </form>
  )
}

function Choice({ checked, onChange, children }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 py-1.5">
      <input type="checkbox" className="h-4 w-4 accent-ink" checked={checked} onChange={onChange} />
      {children}
    </label>
  )
}
