import { createContext, useContext } from 'react'
import type { User } from '@/api/types'

export interface AuthState {
  /** Utilisateur connecté, ou null si personne n'est connecté. */
  user: User | null
  /** True pendant la vérification initiale du jeton JWT (/auth/me). */
  isLoading: boolean
  /** remember = true : la session survit à la fermeture du navigateur. */
  login: (user: User, remember?: boolean) => void
  logout: () => void
  /** Met à jour l'utilisateur connecté (ex. nom modifié dans l'écran Utilisateurs) sans changer de session. */
  update: (user: User) => void
}

export const AuthContext = createContext<AuthState | null>(null)

/** Accès à l'utilisateur connecté depuis n'importe quel composant. */
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>')
  return ctx
}
