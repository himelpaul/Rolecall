// Full class names, so Tailwind can find them.
const COLOURS = {
  Admin: 'bg-role-slate',
  Manager: 'bg-role-amber',
  Editor: 'bg-role-pink',
  Viewer: 'bg-role-blue',
  Support: 'bg-role-green',
}

export const colour = (roleName) => COLOURS[roleName] ?? 'bg-role-slate'

/** "Managers", "Editors and Support", "everyone" */
export function audience({ target, roles }) {
  if (target === 'all') return 'everyone'
  return listOf(roles.map((role) => (role.name === 'Support' ? 'Support' : `${role.name}s`)))
}

export function listOf(names) {
  if (names.length < 2) return names.join('')
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}
