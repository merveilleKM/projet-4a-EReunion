import { useMemo, useState, type ReactNode } from 'react'
import type { User } from '@/api/types'
import { AuthContext, type AuthState } from './auth-context'

const STORAGE_KEY = 'ereunion.user'

/**
 * « Se souvenir de moi » :
 * - coché   -> localStorage   : la session survit à la fermeture du navigateur
 * - décoché -> sessionStorage : la session s'arrête à la fermeture de l'onglet
 */
function readSavedUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? sessionStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

function clearSavedUser() {
  localStorage.removeItem(STORAGE_KEY)
  sessionStorage.removeItem(STORAGE_KEY)
}

/**
 * Authentification provisoire (données fictives) : l'utilisateur est gardé dans
 * le navigateur. Avec le backend, on y stockera aussi le jeton JWT.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(readSavedUser)

  const value = useMemo<AuthState>(
    () => ({
      user,
      login: (u, remember = true) => {
        clearSavedUser()
        ;(remember ? localStorage : sessionStorage).setItem(STORAGE_KEY, JSON.stringify(u))
        setUser(u)
      },
      logout: () => {
        clearSavedUser()
        setUser(null)
      },
    }),
    [user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
