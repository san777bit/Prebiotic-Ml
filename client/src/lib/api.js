const TOKEN_KEY = 'formose-token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) =>
  token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY)

export class RequestError extends Error {
  constructor(status, message, details = []) {
    super(message)
    this.status = status
    this.details = details // [{ field, message }] for invalid forms
  }
}

/** Calls our API: adds the token, sends and reads JSON, turns every failure into RequestError. */
export async function api(path, { method = 'GET', body, signal } = {}) {
  const token = getToken()
  let res
  try {
    res = await fetch(`/api${path}`, {
      method,
      signal,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body && JSON.stringify(body),
    })
  } catch (err) {
    if (err.name === 'AbortError') throw err
    throw new RequestError(0, 'The server does not answer. Check your connection and try again')
  }
  if (res.status === 204) return null
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event('session-expired'))
    throw new RequestError(res.status, data?.error?.message ?? 'The server does not answer. Check your connection and try again', data?.error?.details)
  }
  return data
}
