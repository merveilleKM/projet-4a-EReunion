import { Send } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useInviteUser, useResendInvite, useUpdateUser } from '@/api/hooks/useUsers'
import type { Role, User } from '@/api/types'
import { UserRuleError } from '@/api/users'
import { useAuth } from '@/app/auth-context'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/use-toast'
import { cn } from '@/lib/utils'
import { EMAIL_PATTERN } from '@/lib/validation'

const ROLES: Role[] = ['redacteur', 'admin']
const MIN_PASSWORD = 6
type Errors = Partial<Record<'fullName' | 'email' | 'password', string>>

/**
 * Créer un utilisateur / modifier un compte (UC9) relié à POST /users et PATCH /users/:id.
 */
export function UserDialog({ user, onClose }: { user?: User; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const auth = useAuth()
  const invite = useInviteUser()
  const update = useUpdateUser()
  const resend = useResendInvite()
  const isSelf = user?.id === auth.user?.id
  const isFr = i18n.language.startsWith('fr')

  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<Role>(user?.role ?? 'redacteur')
  const [errors, setErrors] = useState<Errors>({})
  const busy = invite.isPending || update.isPending

  const onError = (error: Error) => {
    if (error instanceof UserRuleError && error.code === 'emailTaken') {
      setErrors({ email: t('users.dialog.errors.emailTaken') })
      document.getElementById('user-email')?.focus()
    } else toast.error(t('users.error'))
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next: Errors = {}
    if (!fullName.trim()) next.fullName = t('users.dialog.errors.fullName')
    if (!email.trim()) next.email = t('users.dialog.errors.emailRequired')
    else if (!EMAIL_PATTERN.test(email.trim())) next.email = t('users.dialog.errors.emailInvalid')
    if (!user && password.length < MIN_PASSWORD) {
      next.password = isFr
        ? `Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.`
        : `Password must be at least ${MIN_PASSWORD} characters.`
    } else if (user && password.length > 0 && password.length < MIN_PASSWORD) {
      next.password = isFr
        ? `Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.`
        : `Password must be at least ${MIN_PASSWORD} characters.`
    }
    setErrors(next)
    const first = (['fullName', 'email', 'password'] as const).find((k) => next[k])
    if (first) {
      document.getElementById(`user-${first === 'fullName' ? 'name' : first}`)?.focus()
      return
    }

    if (!user) {
      invite.mutate(
        { fullName: fullName.trim(), email: email.trim(), role, password },
        {
          onSuccess: (u) => {
            toast.success(t('users.invited', { email: u.email }))
            onClose()
          },
          onError,
        },
      )
      return
    }
    update.mutate(
      {
        id: user.id,
        actorId: auth.user?.id ?? '',
        changes: {
          fullName: fullName.trim(),
          role: isSelf ? undefined : role,
          password: password || undefined,
        },
      },
      {
        onSuccess: (u) => {
          if (isSelf && auth.user) auth.update({ ...auth.user, fullName: u.fullName, email: u.email })
          toast.success(t('users.saved', { name: u.fullName }))
          onClose()
        },
        onError,
      },
    )
  }

  const resendInvite = () =>
    user &&
    resend.mutate(
      { id: user.id },
      {
        onSuccess: () => toast.success(t('users.resent', { email: user.email })),
        onError: () => toast.error(t('users.error')),
      },
    )

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent closeLabel={t('common.close')}>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <DialogHeader className="mb-0">
            <DialogTitle>{user ? t('users.dialog.editTitle') : t('users.dialog.inviteTitle')}</DialogTitle>
            <DialogDescription className="text-small">
              {user ? t('users.dialog.editText') : t('users.dialog.inviteText')}
            </DialogDescription>
          </DialogHeader>

          <Field id="user-name" label={t('users.dialog.fullName')} error={errors.fullName}>
            <Input
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value)
                setErrors((x) => ({ ...x, fullName: undefined }))
              }}
              autoComplete="off"
            />
          </Field>
          <Field id="user-email" label={t('users.dialog.email')} error={errors.email}>
            <Input
              type="email"
              value={email}
              disabled={Boolean(user)}
              onChange={(e) => {
                setEmail(e.target.value)
                setErrors((x) => ({ ...x, email: undefined }))
              }}
              placeholder={t('users.dialog.emailPlaceholder')}
              autoComplete="off"
            />
          </Field>
          <Field
            id="user-password"
            label={isFr ? (user ? 'Nouveau mot de passe (optionnel)' : 'Mot de passe') : user ? 'New password (optional)' : 'Password'}
            hint={
              isFr
                ? user
                  ? 'Laisser vide pour conserver le mot de passe actuel.'
                  : `${MIN_PASSWORD} caractères minimum.`
                : user
                  ? 'Leave empty to keep the current password.'
                  : `At least ${MIN_PASSWORD} characters.`
            }
            error={errors.password}
          >
            <Input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setErrors((x) => ({ ...x, password: undefined }))
              }}
              autoComplete="new-password"
            />
          </Field>

          <fieldset disabled={isSelf} className="flex min-w-0 flex-col gap-2" aria-describedby={isSelf ? 'user-role-self' : undefined}>
            <legend className="mb-2 text-body font-semibold text-text">{t('users.dialog.role')}</legend>
            {ROLES.map((r) => {
              const checked = role === r
              return (
                <label
                  key={r}
                  className={cn(
                    'flex items-start gap-3 rounded-card border px-3 py-2.5',
                    'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
                    isSelf ? 'cursor-not-allowed opacity-70' : 'cursor-pointer',
                    checked ? 'border-primary bg-primary-light' : 'border-border bg-surface hover:bg-background',
                  )}
                >
                  <input
                    type="radio"
                    name="user-role"
                    value={r}
                    checked={checked}
                    onChange={() => setRole(r)}
                    className="sr-only"
                  />
                  <span
                    className={cn(
                      'mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full border bg-surface',
                      checked ? 'border-primary' : 'border-border-strong',
                    )}
                    aria-hidden
                  >
                    {checked && <span className="size-2.5 rounded-full bg-primary" />}
                  </span>
                  <span className="flex flex-col">
                    <span className="text-body font-semibold text-text">{t(`roles.${r}`)}</span>
                    <span className="text-small text-text-muted">{t(`users.dialog.roleHelp.${r}`)}</span>
                  </span>
                </label>
              )
            })}
            {isSelf && (
              <p id="user-role-self" className="text-small text-text-muted">
                {t('users.dialog.selfRole')}
              </p>
            )}
          </fieldset>

          <DialogFooter className="mt-2 sm:items-center">
            {user?.status === 'invited' && (
              <Button variant="ghost" className="sm:mr-auto" onClick={resendInvite} disabled={resend.isPending}>
                <Send aria-hidden />
                {t('users.actions.resend')}
              </Button>
            )}
            <Button variant="secondary" onClick={onClose} disabled={busy}>
              {t('users.dialog.cancel')}
            </Button>
            <Button type="submit" disabled={busy}>
              {user ? t('users.dialog.save') : t('users.dialog.send')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
