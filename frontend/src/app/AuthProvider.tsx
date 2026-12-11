import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { fetchCurrentUser } from '@/api/auth'
import { getToken, onUnauthorized, setToken } from '@/api/client'
import type { User } from '@/api/types'
import { AuthContext, type AuthState } from './auth-context'

/**
 * Authentification JWT reliée au backend FastAPI (/auth/login et /auth/me).
 * Le jeton est stocké en localStorage (se souvenir de moi) ou sessionStorage.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getToken()))

  useEffect(() => {
    if (!getToken()) return
    let cancelled = false
    fetchCurrentUser()
      .then((me) => {
        if (!cancelled) setUser(me)
      })
      .catch(() => {
        setToken(null)
        if (!cancelled) setUser(null)
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    return onUnauthorized(() => {
      setUser(null)
      queryClient.clear()
    })
  }, [queryClient])

  const login = useCallback(
    (u: User) => {
      setUser(u)
      queryClient.clear()
    },
    [queryClient],
  )

  const logout = useCallback(() => {
    setToken(null)
    setUser(null)
    queryClient.clear()
  }, [queryClient])

  const update = useCallback((u: User) => {
    setUser(u)
  }, [])

  const value = useMemo<AuthState>(
    () => ({ user, isLoading, login, logout, update }),
    [user, isLoading, login, logout, update],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
