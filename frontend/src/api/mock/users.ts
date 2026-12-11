import type { User } from '../types'

/** Il y a `minutes` minutes (les dates restent récentes quel que soit le jour de la démo). */
const ago = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()

/**
 * Comptes fictifs utilisés tant que le backend (feature/back-auth) n'est pas branché.
 * Les 5 premiers reprennent le Figma (écran 13). Alice reste rédactrice (le Figma la montre
 * admin) : c'est le compte de démonstration du rôle Rédacteur sur l'écran de connexion.
 * Ce tableau est modifié par api/users.ts (invitations, rôles, désactivations).
 */
export const mockUsers: User[] = [
  { id: 'u1', fullName: 'Olivier Mogonel', email: 'olivier.mogonel@videosynthese.com', role: 'admin', status: 'active', lastActiveAt: ago(0), color: 'pink' },
  { id: 'u2', fullName: 'Alice Dupont', email: 'alice.dupont@videosynthese.com', role: 'redacteur', status: 'active', lastActiveAt: ago(95), color: 'blue' },
  { id: 'u3', fullName: 'Marc Lefèvre', email: 'marc.lefevre@videosynthese.com', role: 'redacteur', status: 'active', lastActiveAt: ago(99), color: 'teal' },
  { id: 'u4', fullName: 'Sophie Martin', email: 'sophie.martin@videosynthese.com', role: 'redacteur', status: 'invited', lastActiveAt: null, color: 'orange' },
  { id: 'u5', fullName: 'Karim Benali', email: 'karim.benali@videosynthese.com', role: 'redacteur', status: 'deactivated', lastActiveAt: ago(60 * 24 * 41), color: 'violet' },
  { id: 'u6', fullName: 'Julie Roux', email: 'julie.roux@videosynthese.com', role: 'redacteur', status: 'active', lastActiveAt: ago(60 * 26), color: 'green' },
  { id: 'u7', fullName: 'Thomas Petit', email: 'thomas.petit@videosynthese.com', role: 'redacteur', status: 'active', lastActiveAt: ago(60 * 24 * 3), color: 'sky' },
  { id: 'u8', fullName: 'Nadia Haddad', email: 'nadia.haddad@videosynthese.com', role: 'admin', status: 'active', lastActiveAt: ago(60 * 24 * 6), color: 'slate' },
]

/** Mot de passe commun aux comptes de démonstration. */
export const MOCK_PASSWORD = 'demo'
