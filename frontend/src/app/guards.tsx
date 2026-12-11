import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { Role } from '@/api/types'
import { useAuth } from './auth-context'

/** Routes protégées : sans connexion, on est renvoyé vers /login (puis ramené à la page demandée). */
export function RequireAuth() {
  const { user, isLoading } = useAuth()
  const { t } = useTranslation()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-body text-text-muted">
        {t('meetings.loading')}
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/** Routes réservées à un rôle (ex. admin pour /admin/*, /syntheses, /dashboard). */
export function RequireRole({ role }: { role: Role }) {
  const { user } = useAuth()
  const { t } = useTranslation()
  if (user?.role !== role) {
    return (
      <div className="p-8">
        <h1 className="text-h1">{t('forbidden.title')}</h1>
        <p className="mt-1 text-body text-text-muted">{t('forbidden.text')}</p>
      </div>
    )
  }
  return <Outlet />
}
