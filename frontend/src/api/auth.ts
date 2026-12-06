import { MOCK_PASSWORD, mockUsers } from './mock/users'
import type { User } from './types'

/** Erreur renvoyée quand l'email ou le mot de passe est incorrect (équivalent d'un HTTP 401). */
export class InvalidCredentialsError extends Error {
  constructor() {
    super('invalid_credentials')
  }
}

/** Petit délai pour simuler le temps de réponse du serveur (et voir l'état « chargement »). */
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Connexion. Version fictive : compare avec les comptes de api/mock/users.ts.
 * Avec le backend, cette fonction fera un POST /api/auth/login et renverra
 * l'utilisateur + le jeton JWT ; les écrans n'auront pas à changer.
 */
export async function signIn(email: string, password: string): Promise<User> {
  await delay(600)
  const user = mockUsers.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())
  if (!user || password !== MOCK_PASSWORD) throw new InvalidCredentialsError()
  return user
}
