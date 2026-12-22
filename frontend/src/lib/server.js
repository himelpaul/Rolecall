async function request(path, { as, body, ...options } = {}) {
  const headers = {}
  if (as) headers['X-User-Id'] = as
  if (body) headers['Content-Type'] = 'application/json'

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
    body: body && JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`${response.status} on ${path}`)
  return response.status === 204 ? null : response.json()
}

export const getUsers = () => request('/users')
export const getRoles = () => request('/roles')
export const getInbox = (as) => request('/notifications', { as })
export const getSent = (as) => request('/notifications/sent', { as })
export const send = (as, body) => request('/notifications', { as, method: 'POST', body })
export const markRead = (as, id, isRead) =>
  request(`/notifications/${id}`, { as, method: 'PATCH', body: { is_read: isRead } })
export const markAllRead = (as) => request('/notifications/read-all', { as, method: 'POST' })
