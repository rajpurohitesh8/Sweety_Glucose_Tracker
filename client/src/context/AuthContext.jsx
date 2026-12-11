import { useCallback, useMemo, useState } from 'react'
import { apiRequest } from '../api.js'
import { AuthContext } from './auth-context.js'

const STORAGE_KEY = 'sweety.auth'

function getStoredAuth() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (stored?.token && stored?.user) return stored
  } catch {
    localStorage.removeItem(STORAGE_KEY)
  }
  return null
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(getStoredAuth)

  const saveAuth = useCallback((result) => {
    const nextAuth = { token: result.token, user: result.user }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextAuth))
    setAuth(nextAuth)
    return nextAuth
  }, [])

  const login = useCallback(async (email, password) => {
    const result = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
    })
    return saveAuth(result)
  }, [saveAuth])

  const register = useCallback(async (name, email, password) => {
    const result = await apiRequest('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    })
    return saveAuth(result)
  }, [saveAuth])

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY)
    setAuth(null)
  }, [])

  const value = useMemo(() => ({
    token: auth?.token ?? null,
    user: auth?.user ?? null,
    isAuthenticated: Boolean(auth?.token && auth?.user),
    login,
    register,
    logout,
  }), [auth, login, logout, register])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
