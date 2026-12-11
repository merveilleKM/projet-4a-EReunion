import type { PaletteColor } from '@/components/meeting/colors'

const TOKEN_STORAGE_KEY = 'ereunion.token'
const API_BASE = '/api'

const PALETTE: PaletteColor[] = ['blue', 'teal', 'orange', 'violet', 'pink', 'green', 'sky']

type UnauthorizedListener = () => void
const unauthorizedListeners = new Set<UnauthorizedListener>()

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY) ?? sessionStorage.getItem(TOKEN_STORAGE_KEY)
}

export function setToken(token: string | null, remember = true): void {
  localStorage.removeItem(TOKEN_STORAGE_KEY)
  sessionStorage.removeItem(TOKEN_STORAGE_KEY)
  if (token) {
    ;(remember ? localStorage : sessionStorage).setItem(TOKEN_STORAGE_KEY, token)
  }
}

export function isPersistentSession(): boolean {
  return Boolean(localStorage.getItem(TOKEN_STORAGE_KEY))
}

export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener)
  return () => unauthorizedListeners.delete(listener)
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function parseErrorDetail(body: unknown, fallbackStatus: number): string {
  if (body && typeof body === 'object' && 'detail' in body) {
    const detail = (body as { detail: unknown }).detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail)) {
      return detail
        .map((item) => {
          if (item && typeof item === 'object' && 'msg' in item) {
            const loc = Array.isArray((item as { loc?: unknown[] }).loc)
              ? (item as { loc: unknown[] }).loc.slice(1).join('.')
              : ''
            const msg = String((item as { msg: unknown }).msg).replace(/^Value error, /, '')
            return loc ? `${loc}: ${msg}` : msg
          }
          return String(item)
        })
        .join(' ; ')
    }
  }
  return `HTTP ${fallbackStatus}`
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  const token = getToken()
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const isFormBody = init.body instanceof FormData || init.body instanceof URLSearchParams
  if (init.body && !isFormBody && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_BASE}${path}`, { ...init, headers })

  if (response.status === 401 && path !== '/auth/login') {
    setToken(null)
    unauthorizedListeners.forEach((listener) => listener())
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new ApiError(response.status, parseErrorDetail(body, response.status))
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

export function getVideoUrl(meetingId: string | number, revision?: number): string {
  const params = new URLSearchParams()
  const token = getToken()
  if (token) params.set('token', token)
  if (revision !== undefined) params.set('v', String(revision))
  const qs = params.toString()
  return `${API_BASE}/meetings/${meetingId}/video${qs ? `?${qs}` : ''}`
}

/** Couleur stable dans la palette à partir d'un nom ou d'un identifiant. */
export function colorForKey(key: string | number): PaletteColor {
  const s = String(key).trim().toLowerCase()
  let hash = 0
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) | 0
  }
  return PALETTE[Math.abs(hash) % PALETTE.length]!
}

/** Clé normalisée d'un participant (pour croiser un même intervenant sur plusieurs réunions). */
export function personKey(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

export function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function writeJsonStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Stockage plein ou bloqué : on continue sans interrompre l'interface
  }
}
