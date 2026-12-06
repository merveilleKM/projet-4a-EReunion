import type { User } from '../types'

/** Comptes fictifs utilisés tant que le backend (feature/back-auth) n'est pas branché. */
export const mockUsers: User[] = [
  { id: 'u1', fullName: 'Olivier Mogonel', email: 'olivier.mogonel@ereunion.fr', role: 'admin' },
  { id: 'u2', fullName: 'Alice Dupont', email: 'alice.dupont@ereunion.fr', role: 'redacteur' },
]
