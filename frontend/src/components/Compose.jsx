import { useState } from 'react'
import { listOf, paper } from '../lib/roles'

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export default function Compose({ roles, users, onSend }) {
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [picked, setPicked] = useState([]) // role ids; empty means everyone
  const [state, setState] = useState('idle') // idle, sending, sent, failed
  const [reached, setReached] = useState('')

  const toEveryone = picked.length === 0
  const receivers = toEveryone ? users : users.filter((user) => picked.includes(user.role.id))
  const copies = toEveryone ? roles : roles.filter((role) => picked.includes(role.id))
  const count = receivers.length === 1 ? receivers[0].name : `${receivers.length} people`

  function toggle(id) {
    setPicked((now) => (now.includes(id) ? now.filter((other) => other !== id) : [...now, id]))
  }

  async function submit(event) {
    event.preventDefault()
    if (state === 'sending') return
    setState('sending')
    try {
      await Promise.all([
        onSend({
          title,
          message,
          target: toEveryone ? 'all' : 'roles',
          role_ids: picked,
        }),
        wait(copies.length * 70 + 420), // let the copies leave first
      ])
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
    <section
      aria-labelledby="compose"
      className={`relative mb-10 mr-10 ${state === 'sending' ? 'sending' : ''}`}
    >
      {/* One coloured copy per role, tucked under the form. */}
      {roles.map((role) => {
        const place = copies.findIndex((copy) => copy.id === role.id)
        const offset = place < 0 ? 0 : (place + 1) * 7
        return (
          <div
            key={role.id}
            aria-hidden="true"
            className={`copy ${place < 0 ? '' : 'picked'} ${paper(role.name)} absolute inset-0 border border-ink`}
            style={{ transform: `translate(${offset}px, ${offset}px)`, zIndex: 10 - place, '--i': place }}
          />
        )
      })}

      <form onSubmit={submit} className="relative z-20 border border-ink bg-white p-5 sm:p-7">
        <h2 id="compose" className="text-2xl font-bold">
          Write a notice
        </h2>

        <label htmlFor="title" className="mt-5 block font-semibold">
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

        <label htmlFor="message" className="mt-4 block font-semibold">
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
          <legend className="font-semibold">Who gets a copy</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            <Slip checked={toEveryone} onChange={() => setPicked([])} color="bg-white">
              Everyone
            </Slip>
            {roles.map((role) => (
              <Slip
                key={role.id}
                checked={picked.includes(role.id)}
                onChange={() => toggle(role.id)}
                color={paper(role.name)}
              >
                {role.name}
              </Slip>
            ))}
          </div>
        </fieldset>

        <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
          <button className="button" disabled={state === 'sending' || receivers.length === 0}>
            {state === 'sending' ? 'Sending' : `Send to ${count}`}
          </button>
          <p role="status" className="min-w-0 flex-1">
            {state === 'sent' && `Sent to ${reached}.`}
            {state === 'failed' && (
              <span className="font-medium text-[#a3201b]">
                Not sent. Check that the server is running, then send it again.
              </span>
            )}
          </p>
        </div>
      </form>
    </section>
  )
}

function Slip({ checked, onChange, color, children }) {
  return (
    <label
      className={`${color} flex cursor-pointer items-center gap-2 rounded-sm border px-3 py-1.5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
        checked ? 'border-ink font-semibold' : 'border-ink/25'
      }`}
    >
      <input type="checkbox" className="sr-only" checked={checked} onChange={onChange} />
      <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true" fill="none" stroke="currentColor">
        <rect x="1" y="1" width="14" height="14" fill="#fff" strokeWidth="1.2" />
        {checked && <path d="M3.5 8.2l3 3.3 6-7.5" strokeWidth="2" />}
      </svg>
      {children}
    </label>
  )
}
