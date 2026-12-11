import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import api, { TOKEN_KEY } from '../api/client'
import type { User } from '../types'
import { AuthContext } from './AuthContext'

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)))

  // Restore the session if a token is stored.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false))
  }, [])

  const accept = (data: { token: string; user: User }) => {
    localStorage.setItem(TOKEN_KEY, data.token)
    setUser(data.user)
  }

  const login = useCallback(async (email: string, password: string) => {
    accept((await api.post('/auth/login', { email, password })).data)
  }, [])

  const register = useCallback(async (name: string, email: string, password: string) => {
    accept((await api.post('/auth/register', { name, email, password })).data)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
