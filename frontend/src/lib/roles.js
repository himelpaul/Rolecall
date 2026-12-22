/** "Managers", "Editors and Support", "everyone" */
export function audience({ target, roles }) {
  if (target === 'all') return 'everyone'
  return listOf(roles.map((role) => (role.name === 'Support' ? 'Support' : `${role.name}s`)))
}

export function listOf(names) {
  if (names.length < 2) return names.join('')
  return `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}
