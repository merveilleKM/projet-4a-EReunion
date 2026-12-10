import { useTranslation } from 'react-i18next'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/app/auth-context'
import { mockUsers } from '@/api/mock/users'
import type { User } from '@/api/types'
import { Logo } from '@/components/layout/Logo'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

/**
 * 01 · Sign in — VERSION PROVISOIRE.
 * Permet d'entrer avec l'un des deux rôles pour tester la structure de l'app ;
 * le vrai écran du Figma (formulaire email / mot de passe) sera codé à l'étape suivante.
 */
export default function LoginPage() {
  const { t } = useTranslation()
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Page demandée avant la redirection vers /login (voir RequireAuth)
  const from = (location.state as { from?: string } | null)?.from ?? '/meetings'

  if (user) return <Navigate to={from} replace />

  const enter = (u: User) => {
    login(u)
    navigate(from, { replace: true })
  }

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <Card className="flex w-full max-w-sm flex-col gap-4 p-8">
        <Logo />
        <h1 className="text-h2">{t('pages.login.title')}</h1>
        <p className="text-small text-text-muted">{t('login.demo')}</p>
        <Button onClick={() => enter(mockUsers[0]!)}>{t('login.asAdmin')}</Button>
        <Button variant="secondary" onClick={() => enter(mockUsers[1]!)}>
          {t('login.asEditor')}
        </Button>
      </Card>
    </main>
  )
}
