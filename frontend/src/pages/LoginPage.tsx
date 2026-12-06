import { useMutation } from '@tanstack/react-query'
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Radio, Users, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/app/auth-context'
import { InvalidCredentialsError, signIn } from '@/api/auth'
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher'
import { Logo } from '@/components/layout/Logo'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/**
 * 01 · Sign in — route /login (epic E1 : authentification et rôles).
 * Écran en deux moitiés : panneau de marque bleu marine à gauche, formulaire à droite.
 * Sur petit écran, seul le formulaire est affiché (avec le logo au-dessus).
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type FieldErrors = { email?: string; password?: string }

/** Une ligne d'argument du panneau de marque : icône dans un carré translucide + texte. */
function Feature({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <li className="flex items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-surface/12">
        <Icon className="size-[18px] text-surface" aria-hidden />
      </span>
      <span className="text-body font-semibold text-surface">{text}</span>
    </li>
  )
}

export default function LoginPage() {
  const { t } = useTranslation()
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  // Page demandée avant la redirection vers /login (voir RequireAuth dans app/guards.tsx)
  const from = (location.state as { from?: string } | null)?.from ?? '/meetings'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(true)
  const [showForgotHelp, setShowForgotHelp] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    document.title = `${t('login.title')} · E-Réunion`
  }, [t])

  // useMutation (TanStack Query) gère pour nous les états « en cours » et « erreur » de l'appel
  const mutation = useMutation({
    mutationFn: () => signIn(email, password),
    onSuccess: (u) => {
      login(u, remember)
      navigate(from, { replace: true })
    },
  })

  // Déjà connecté : inutile d'afficher le formulaire
  if (user) return <Navigate to={from} replace />

  // Vérifications côté navigateur avant d'appeler l'API
  const validate = (): FieldErrors => {
    const next: FieldErrors = {}
    if (!email.trim()) next.email = t('login.errors.emailRequired')
    else if (!EMAIL_PATTERN.test(email.trim())) next.email = t('login.errors.emailInvalid')
    if (!password) next.password = t('login.errors.passwordRequired')
    return next
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const next = validate()
    setErrors(next)
    // Accessibilité : on place le curseur sur le premier champ en erreur
    if (next.email) return emailRef.current?.focus()
    if (next.password) return passwordRef.current?.focus()
    mutation.mutate()
  }

  const serverError = mutation.error
    ? mutation.error instanceof InvalidCredentialsError
      ? t('login.errors.invalidCredentials')
      : t('login.errors.unknown')
    : null

  return (
    <div className="grid min-h-dvh bg-surface lg:grid-cols-2">
      {/* Panneau de marque (masqué sur petit écran) */}
      <aside className="hidden flex-col bg-navy p-14 lg:flex">
        <Logo variant="light" />
        <div className="flex flex-1 flex-col justify-center gap-5 py-12">
          <p className="max-w-[560px] text-display text-surface">{t('login.hero.title')}</p>
          <p className="max-w-[520px] text-body text-surface/85">{t('login.hero.text')}</p>
          <ul className="flex flex-col gap-5">
            <Feature icon={Radio} text={t('login.hero.feature1')} />
            <Feature icon={Users} text={t('login.hero.feature2')} />
            <Feature icon={CheckCircle2} text={t('login.hero.feature3')} />
          </ul>
        </div>
        <p className="text-small text-surface/60">{t('login.footer')}</p>
      </aside>

      {/* Formulaire */}
      <main className="flex items-center justify-center px-4 py-12">
        <div className="flex w-full max-w-[380px] flex-col gap-5">
          <div className="mb-4 lg:hidden">
            <Logo />
          </div>

          <div className="flex flex-col gap-5">
            <h1 className="text-h1 text-text">{t('login.title')}</h1>
            <p className="text-body text-text-muted">{t('login.subtitle')}</p>
          </div>

          <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
            <Field id="login-email" label={t('login.email')} error={errors.email}>
              <Input
                ref={emailRef}
                type="email"
                autoComplete="username"
                placeholder={t('login.emailPlaceholder')}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>

            {/* Mot de passe : écrit sans <Field> car le champ est accompagné du bouton « œil » */}
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="login-password">{t('login.password')}</Label>
              <div className="relative">
                <Input
                  ref={passwordRef}
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={errors.password ? true : undefined}
                  aria-describedby={errors.password ? 'login-password-message' : undefined}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? t('login.hidePassword') : t('login.showPassword')}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex w-10 cursor-pointer items-center justify-center text-text-muted hover:text-text"
                >
                  {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                </button>
              </div>
              {errors.password && (
                <p id="login-password-message" className="flex items-center gap-1.5 text-small text-error">
                  <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
                  {errors.password}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Checkbox
                id="login-remember"
                checked={remember}
                onCheckedChange={(v) => setRemember(v === true)}
                className="size-4"
              />
              <Label htmlFor="login-remember" className="cursor-pointer text-small font-normal">
                {t('login.remember')}
              </Label>
              <button
                type="button"
                onClick={() => setShowForgotHelp((v) => !v)}
                aria-expanded={showForgotHelp}
                aria-controls="login-forgot-help"
                className="ml-auto cursor-pointer text-small text-primary hover:underline"
              >
                {t('login.forgot')}
              </button>
            </div>
            {showForgotHelp && (
              <p id="login-forgot-help" className="-mt-2 text-small text-text-muted">
                {t('login.forgotHelp')}
              </p>
            )}

            {serverError && (
              <p
                role="alert"
                className="flex items-center gap-2 rounded-field bg-error-bg px-3 py-2 text-small text-error"
              >
                <AlertTriangle className="size-4 shrink-0" aria-hidden />
                {serverError}
              </p>
            )}

            <Button type="submit" className="w-full" disabled={mutation.isPending}>
              {mutation.isPending ? t('login.submitting') : t('login.submit')}
            </Button>
          </form>

          <div className="flex justify-center">
            <LanguageSwitcher variant="inline" />
          </div>

          {/* Aide provisoire tant que le backend n'existe pas */}
          <p className="rounded-field bg-neutral-bg px-3 py-2 text-small text-text-muted">{t('login.demo')}</p>
        </div>
      </main>
    </div>
  )
}
