export type Participant = { id: number; name: string; job_title: string }
export type Meeting = { id: number; title: string; date: string; agenda: string; has_video: boolean }
export type MeetingDetail = Meeting & { participants: Participant[] }
export type Block = {
  id: number; meeting_id: number; participant_id: number | null
  theme: string; start_s: number; end_s: number | null; text: string; validated: boolean
}
export type User = { id: number; email: string; role: 'admin' | 'redacteur' }

export const getToken = () => localStorage.getItem('token')
export const setToken = (t: string | null) =>
  t ? localStorage.setItem('token', t) : localStorage.removeItem('token')

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  const token = getToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  const res = await fetch(`/api${path}`, { ...init, headers })
  if (res.status === 401 && path !== '/auth/login') {
    setToken(null)
    window.location.href = '/login'
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null)
    const d = body?.detail
    throw new Error(typeof d === 'string' ? d : Array.isArray(d) ? d.map((e) => e.msg).join(', ') : `Error ${res.status}`)
  }
  return res.status === 204 ? (undefined as T) : res.json()
}

export const fmt = (s: number) => {
  const m = Math.floor(s / 60), sec = Math.floor(s % 60)
  return `${m}:${sec.toString().padStart(2, '0')}`
}
