/**
 * Types de données partagés par les écrans.
 * Ils décrivent ce que renverra l'API backend ; en attendant, les données
 * fictives de api/mock/ respectent ces mêmes types.
 */

/** Rôles de l'application (epic E1) : l'admin a en plus les écrans d'administration et de pilotage. */
export type Role = 'admin' | 'redacteur'

export interface User {
  id: string
  fullName: string
  email: string
  role: Role
}
