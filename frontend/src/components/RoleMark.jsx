import { colour } from '../lib/roles'

export default function RoleMark({ role }) {
  return <span aria-hidden="true" className={`${colour(role.name)} h-2.5 w-2.5 shrink-0 rounded-[2px]`} />
}
