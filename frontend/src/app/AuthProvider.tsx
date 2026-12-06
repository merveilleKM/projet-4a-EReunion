import { useMemo, useState, type ReactNode } from 'react'
import type { User } from '@/api/types'
import { AuthContext, type AuthState } from './auth-context'

const STORAGE_KEY = 'ereunion.user'

function readSavedUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

/**
 * Authentification provisoire (données fictives) : l'utilisateur est gardé dans
 * le navigateur. Avec le backend, login() appellera l'API et stockera le jeton JWT.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(readSavedUser)

  const value = useMemo<AuthState>(
    () => ({
      user,
      login: (u) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(u))
        setUser(u)
      },
      logout: () => {
        localStorage.removeItem(STORAGE_KEY)
        setUser(null)
      },
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
