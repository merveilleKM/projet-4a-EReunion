import { useMutation } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { changePassword, WrongPasswordError } from '@/api/auth'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/input'
import { useToast } from '@/components/ui/use-toast'

const MIN_LENGTH = 8
const FIELDS = ['current', 'next', 'confirm'] as const
type FieldName = (typeof FIELDS)[number]

/** Changer son mot de passe (pas d'écran dédié dans le Figma) : l'actuel est demandé, le nouveau saisi deux fois. */
export function PasswordDialog({ userId, onClose }: { userId: string; onClose: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const mutation = useMutation({ mutationFn: changePassword })
  const [values, setValues] = useState<Record<FieldName, string>>({ current: '', next: '', confirm: '' })
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({})

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const found: typeof errors = {}
    if (!values.current) found.current = t('settings.password.errors.current')
    if (values.next.length < MIN_LENGTH) found.next = t('settings.password.errors.length', { min: MIN_LENGTH })
    else if (values.next === values.current) found.next = t('settings.password.errors.same')
    if (!found.next && values.confirm !== values.next) found.confirm = t('settings.password.errors.confirm')
    setErrors(found)
    const first = FIELDS.find((f) => found[f])
    if (first) {
      document.getElementById(`password-${first}`)?.focus()
      return
    }
    mutation.mutate(
      { userId, current: values.current, next: values.next },
      {
        onSuccess: () => {
          toast.success(t('settings.password.done'))
          onClose()
        },
        onError: (error) => {
          if (error instanceof WrongPasswordError) {
            setErrors({ current: t('settings.password.errors.wrong') })
            document.getElementById('password-current')?.focus()
          } else toast.error(t('settings.error'))
        },
      },
    )
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !mutation.isPending && onClose()}>
      <DialogContent closeLabel={t('common.close')} className="max-w-md">
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <DialogHeader className="mb-0">
            <DialogTitle>{t('settings.password.title')}</DialogTitle>
            <DialogDescription className="text-small">{t('settings.password.text')}</DialogDescription>
          </DialogHeader>
          {FIELDS.map((name) => (
            <Field
              key={name}
              id={`password-${name}`}
              label={t(`settings.password.${name}`)}
              error={errors[name]}
              hint={name === 'next' ? t('settings.password.hint', { min: MIN_LENGTH }) : undefined}
            >
              <Input
                type="password"
                value={values[name]}
                onChange={(e) => {
                  setValues((v) => ({ ...v, [name]: e.target.value }))
                  setErrors((x) => ({ ...x, [name]: undefined }))
                }}
                autoComplete={name === 'current' ? 'current-password' : 'new-password'}
                autoFocus={name === 'current'}
              />
            </Field>
          ))}
          <DialogFooter className="mt-2">
            <Button variant="secondary" onClick={onClose} disabled={mutation.isPending}>
              {t('settings.cancel')}
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {t('settings.password.submit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
