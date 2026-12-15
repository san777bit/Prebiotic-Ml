import { createContext, useContext, useEffect, useState } from 'react'
import { api, getToken, setToken } from './api.js'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(!getToken()) // with a token we first ask the API who we are

  useEffect(() => {
    const logout = () => {
      setToken(null)
      setUser(null)
    }
    window.addEventListener('session-expired', logout)
    if (getToken()) {
      api('/auth/me').then(({ user }) => setUser(user)).catch(() => {}).finally(() => setReady(true))
    }
    return () => window.removeEventListener('session-expired', logout)
  }, [])

  /** action is 'login' or 'register' */
  async function enter(action, form) {
    const { user, token } = await api(`/auth/${action}`, { method: 'POST', body: form })
    setToken(token)
    setUser(user)
  }
  function leave() {
    setToken(null)
    setUser(null)
  }

  return <AuthContext value={{ user, ready, enter, leave }}>{children}</AuthContext>
}
