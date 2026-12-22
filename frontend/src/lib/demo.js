/**
 * Stands in for the server in the live demo. Same calls and answers as
 * server.js, but everything is kept in this browser, and other open tabs are
 * told about changes with a BroadcastChannel instead of a WebSocket.
 */

const KEY = 'rolecall-demo'
const MINUTE = 60_000
const HOUR = 60 * MINUTE

const roles = ['Admin', 'Manager', 'Editor', 'Viewer', 'Support'].map((name, i) => ({ id: i + 1, name }))

const people = [
  ['Himel', 'Admin'],
  ['Mahi', 'Manager'],
  ['Arun', 'Editor'],
  ['Borun', 'Viewer'],
  ['Dip', 'Support'],
  ['Nayeem', 'Manager'],
].map(([name, role], i) => ({ id: i + 1, name, role: roles.find((one) => one.name === role) }))

const byRole = [...people].sort((a, b) => a.role.id - b.role.id || a.id - b.id)

// The same three notices as backend/seed.py.
const samples = [
  {
    title: 'Office closed on Thursday',
    message: 'The office is closed this Thursday. Support stays on call by phone.',
    roles: [],
    age: 72 * HOUR,
    readBy: ['Himel', 'Mahi', 'Arun', 'Dip'],
  },
  {
    title: 'New leave form for managers',
    message: 'Please use the new form for January leave requests. The old one stops working on the 31st.',
    roles: ['Manager'],
    age: 28 * HOUR,
    readBy: ['Nayeem'],
  },
  {
    title: 'Site down for an hour tonight',
    message:
      'We are moving to a new server at 11 PM. Save your drafts before then, and tell anyone who calls that it will be back by midnight.',
    roles: ['Editor', 'Support'],
    age: 2 * HOUR,
    readBy: ['Dip'],
  },
]

function sampleNotices() {
  return samples.map(({ title, message, roles: names, age, readBy }, i) => {
    const sentAt = Date.now() - age
    const roleIds = roles.filter((role) => names.includes(role.name)).map((role) => role.id)
    const notice = makeNotice({ id: i + 1, title, message, roleIds, sentAt })
    for (const person of people) {
      if (readBy.includes(person.name)) notice.readAt[person.id] = iso(sentAt + 20 * MINUTE)
    }
    return notice
  })
}

/** readAt has one entry per person it reaches: a time, or null while unread. */
function makeNotice({ id, title, message, roleIds, sentAt }) {
  const reached = people.filter((person) => !roleIds.length || roleIds.includes(person.role.id))
  return {
    id,
    title,
    message,
    roleIds,
    created_at: iso(sentAt),
    readAt: Object.fromEntries(reached.map((person) => [person.id, null])),
  }
}

const iso = (time) => new Date(time).toISOString()

// Storage. Falls back to memory where the browser blocks it.

let memory = null

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (saved) return saved
  } catch {
    if (memory) return memory
  }
  return save(sampleNotices())
}

function save(notices) {
  memory = notices
  try {
    localStorage.setItem(KEY, JSON.stringify(notices))
  } catch {
    // Kept in memory only.
  }
  return notices
}

function saveAndTell(notices) {
  save(notices)
  // A channel never hears itself. Speaking on a new one lets this tab hear it too.
  const speaker = new BroadcastChannel(KEY)
  speaker.postMessage({ type: 'reads' })
  speaker.close()
}

export function listen(onEvent) {
  const listener = new BroadcastChannel(KEY)
  listener.onmessage = (message) => onEvent(message.data)
  return () => listener.close()
}

// The calls

const shared = (notice) => ({
  id: notice.id,
  title: notice.title,
  message: notice.message,
  created_at: notice.created_at,
  target: notice.roleIds.length ? 'roles' : 'all',
  roles: roles.filter((role) => notice.roleIds.includes(role.id)),
})

const asInboxItem = (notice, userId) => ({
  ...shared(notice),
  sender: people[0].name,
  read_at: notice.readAt[userId],
})

const asSentItem = (notice) => ({
  ...shared(notice),
  recipients: byRole
    .filter((user) => user.id in notice.readAt)
    .map((user) => ({ user, read_at: notice.readAt[user.id] })),
})

const newestFirst = (notices) => [...notices].sort((a, b) => b.id - a.id)

export async function getUsers() {
  const notices = load()
  return byRole.map((user) => ({
    ...user,
    unread: notices.filter((notice) => notice.readAt[user.id] === null).length,
  }))
}

export async function getRoles() {
  return roles
}

export async function getInbox(as) {
  return newestFirst(load())
    .filter((notice) => as in notice.readAt)
    .map((notice) => asInboxItem(notice, as))
}

export async function getSent() {
  return newestFirst(load()).map(asSentItem)
}

export async function send(as, { title, message, role_ids: roleIds }) {
  const notices = load()
  const id = Math.max(0, ...notices.map((notice) => notice.id)) + 1
  const notice = makeNotice({
    id,
    title: title.trim(),
    message: message.trim(),
    roleIds,
    sentAt: Date.now(),
  })
  saveAndTell([...notices, notice])
  return asSentItem(notice)
}

export async function markRead(as, id, isRead) {
  saveAndTell(
    load().map((notice) =>
      notice.id === id
        ? { ...notice, readAt: { ...notice.readAt, [as]: isRead ? iso(Date.now()) : null } }
        : notice,
    ),
  )
}

export async function markAllRead(as) {
  const time = iso(Date.now())
  saveAndTell(
    load().map((notice) =>
      notice.readAt[as] === null ? { ...notice, readAt: { ...notice.readAt, [as]: time } } : notice,
    ),
  )
}

export async function startOver() {
  saveAndTell(sampleNotices())
}
