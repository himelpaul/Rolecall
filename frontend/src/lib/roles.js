// Full class names, so Tailwind can find them.
const PAPER = {
  Admin: 'bg-paper-grey',
  Manager: 'bg-paper-canary',
  Editor: 'bg-paper-pink',
  Viewer: 'bg-paper-blue',
  Support: 'bg-paper-green',
}

export const paper = (roleName) => PAPER[roleName] ?? 'bg-paper-grey'

/** "Managers", "Editors and Support", "everyone" */
export function audience({ target, roles }) {
  if (target === 'all') return 'everyone'
  return listOf(roles.map((role) => (role.name === 'Support' ? 'Support' : `${role.name}s`)))
}

export function listOf(names) {
  if (names.length < 2) return names.join('')
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}
