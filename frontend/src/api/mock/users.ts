import type { User } from '../types'

/** Comptes fictifs utilisés tant que le backend (feature/back-auth) n'est pas branché. */
export const mockUsers: User[] = [
  { id: 'u1', fullName: 'Olivier Mogonel', email: 'olivier.mogonel@videosynthese.com', role: 'admin' },
  { id: 'u2', fullName: 'Alice Dupont', email: 'alice.dupont@videosynthese.com', role: 'redacteur' },
]

/** Mot de passe commun aux comptes de démonstration. */
export const MOCK_PASSWORD = 'demo'
