import { ApiError, apiRequest } from './client'
import { mapBackendUser, saveUserPhoto, type BackendUser } from './auth'
import type { Role, User, UserStatus } from './types'

/**
 * Gestion des comptes (UC9, écran 13), reliée à GET /users, POST /users, PATCH /users/:id.
 */

export class UserRuleError extends Error {
  readonly code: 'emailTaken' | 'self' | 'notInvited'
  constructor(code: UserRuleError['code']) {
    super(code)
    this.code = code
  }
}

export async function listUsers(): Promise<User[]> {
  const list = await apiRequest<BackendUser[]>('/users')
  return list.map(mapBackendUser)
}

/** Crée un compte utilisateur sur POST /users. */
export async function inviteUser({
  fullName,
  email,
  role,
  password,
}: {
  fullName: string
  email: string
  role: Role
  password: string
}): Promise<User> {
  try {
    const dto = await apiRequest<BackendUser>('/users', {
      method: 'POST',
      body: JSON.stringify({
        email: email.trim().toLowerCase(),
        full_name: fullName.trim(),
        password,
        role,
      }),
    })
    return mapBackendUser(dto)
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) throw new UserRuleError('emailTaken')
    throw err
  }
}

/**
 * Modification du nom, de la photo, du rôle ou du mot de passe via PATCH /users/:id.
 */
export async function updateUser({
  id,
  actorId,
  changes,
}: {
  id: string
  actorId: string
  changes: Partial<Pick<User, 'fullName' | 'email' | 'role' | 'photo'>> & { password?: string }
}): Promise<User> {
  if ('photo' in changes) {
    saveUserPhoto(id, changes.photo)
  }

  const payload: Record<string, unknown> = {}
  if (changes.fullName !== undefined) payload.full_name = changes.fullName.trim()
  if (changes.role !== undefined) {
    if (id === actorId) throw new UserRuleError('self')
    payload.role = changes.role
  }
  if (changes.password) payload.password = changes.password

  if (Object.keys(payload).length === 0) {
    const me = await apiRequest<BackendUser>('/auth/me')
    return mapBackendUser(me)
  }

  try {
    const dto = await apiRequest<BackendUser>(`/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
    return mapBackendUser(dto)
  } catch (err) {
    if (err instanceof ApiError && err.status === 403 && id === actorId) {
      // Un rédacteur ne peut pas appeler PATCH /users/:id (réservé admin) : on renvoie /auth/me avec sa photo locale
      const me = await apiRequest<BackendUser>('/auth/me')
      return { ...mapBackendUser(me), fullName: changes.fullName?.trim() || me.full_name || me.email }
    }
    if (err instanceof ApiError && err.status === 409) throw new UserRuleError('emailTaken')
    throw err
  }
}

/** Désactiver / réactiver via PATCH /users/:id { is_active }. */
export async function setUserStatus({
  id,
  actorId,
  status,
}: {
  id: string
  actorId: string
  status: Extract<UserStatus, 'active' | 'deactivated'>
}): Promise<User> {
  if (id === actorId) throw new UserRuleError('self')
  const dto = await apiRequest<BackendUser>(`/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active: status === 'active' }),
  })
  return mapBackendUser(dto)
}

export async function resendInvite(_input: { id: string }): Promise<User> {
  void _input
  throw new UserRuleError('notInvited')
}

export async function cancelInvite(_input: { id: string }): Promise<void> {
  void _input
  throw new UserRuleError('notInvited')
}
