import { ApiError, apiRequest, colorForKey, readJsonStorage, setToken } from './client'
import type { Role, User } from './types'

export interface BackendUser {
  id: number
  email: string
  full_name: string
  role: Role
  is_active: boolean
}

const PHOTOS_KEY = 'ereunion.userPhotos'
const LAST_ACTIVE_KEY = 'ereunion.lastActive'

export function readUserPhoto(userId: string): string | undefined {
  return readJsonStorage<Record<string, string>>(PHOTOS_KEY, {})[userId]
}

export function saveUserPhoto(userId: string, photo?: string): void {
  const map = readJsonStorage<Record<string, string>>(PHOTOS_KEY, {})
  if (photo) map[userId] = photo
  else delete map[userId]
  try {
    localStorage.setItem(PHOTOS_KEY, JSON.stringify(map))
  } catch {
    // ignore storage quota
  }
}

export function touchLastActive(userId: string): string {
  const now = new Date().toISOString()
  const map = readJsonStorage<Record<string, string>>(LAST_ACTIVE_KEY, {})
  map[userId] = now
  try {
    localStorage.setItem(LAST_ACTIVE_KEY, JSON.stringify(map))
  } catch {
    // ignore
  }
  return now
}

export function mapBackendUser(dto: BackendUser): User {
  const id = String(dto.id)
  const fullName = dto.full_name?.trim() || dto.email
  const lastActiveMap = readJsonStorage<Record<string, string>>(LAST_ACTIVE_KEY, {})
  return {
    id,
    fullName,
    email: dto.email,
    role: dto.role,
    status: dto.is_active ? 'active' : 'deactivated',
    lastActiveAt: lastActiveMap[id] ?? null,
    color: colorForKey(fullName),
    photo: readUserPhoto(id),
  }
}

/** Erreur renvoyée quand l'email ou le mot de passe est incorrect (HTTP 401). */
export class InvalidCredentialsError extends Error {
  constructor() {
    super('invalid_credentials')
  }
}

/** Compte désactivé (HTTP 403). */
export class AccountInactiveError extends Error {
  constructor() {
    super('account_inactive')
  }
}

/** Mot de passe actuel incorrect au moment d'en changer. */
export class WrongPasswordError extends Error {}

/**
 * Connexion réelle sur POST /auth/login (OAuth2PasswordRequestForm) puis GET /auth/me.
 */
export async function signIn(email: string, password: string, remember = true): Promise<User> {
  const form = new URLSearchParams()
  form.set('username', email.trim().toLowerCase())
  form.set('password', password)

  let token: { access_token: string }
  try {
    token = await apiRequest<{ access_token: string }>('/auth/login', {
      method: 'POST',
      body: form,
    })
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) throw new InvalidCredentialsError()
    if (err instanceof ApiError && err.status === 403) throw new AccountInactiveError()
    throw err
  }

  setToken(token.access_token, remember)
  try {
    const dto = await apiRequest<BackendUser>('/auth/me')
    const user = mapBackendUser(dto)
    user.lastActiveAt = touchLastActive(user.id)
    return user
  } catch (err) {
    setToken(null)
    throw err
  }
}

/** Restaure la session courante depuis le jeton JWT stocké (GET /auth/me). */
export async function fetchCurrentUser(): Promise<User> {
  const dto = await apiRequest<BackendUser>('/auth/me')
  return mapBackendUser(dto)
}

/**
 * Changement de mot de passe (écran 15) : vérifie le mot de passe actuel via /auth/login,
 * puis met à jour via PATCH /users/:id (disponible pour les administrateurs).
 */
export async function changePassword({
  userId,
  current,
  next,
}: {
  userId: string
  current: string
  next: string
}): Promise<void> {
  const me = await apiRequest<BackendUser>('/auth/me')
  const form = new URLSearchParams()
  form.set('username', me.email)
  form.set('password', current)
  try {
    await apiRequest('/auth/login', { method: 'POST', body: form })
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) throw new WrongPasswordError()
    throw err
  }

  await apiRequest<BackendUser>(`/users/${userId}`, {
    method: 'PATCH',
    body: JSON.stringify({ password: next }),
  })
}
