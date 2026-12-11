import { AlertTriangle, Check, Globe, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useBlocker, useLocation } from 'react-router-dom'
import { useSaveSettings } from '@/api/hooks/useSettings'
import { useUpdateUser } from '@/api/hooks/useUsers'
import { readSettings, RETENTION_MONTHS } from '@/api/settings'
import type { NotificationKind, User, UserSettings } from '@/api/types'
import { UserRuleError } from '@/api/users'
import { useAuth } from '@/app/auth-context'
import { PageHeader } from '@/components/common/PageHeader'
import { Segmented } from '@/components/common/Segmented'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Field, Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { useToast } from '@/components/ui/use-toast'
import type { Language } from '@/i18n'
import { squarePhoto } from '@/lib/image'
import { cn } from '@/lib/utils'
import { EMAIL_PATTERN } from '@/lib/validation'
import { PasswordDialog } from './PasswordDialog'

const SECTIONS = ['profile', 'language', 'notifications', 'recording'] as const
type Section = (typeof SECTIONS)[number]

const NOTIFICATIONS: { kind: NotificationKind; adminOnly?: boolean }[] = [
  { kind: 'toReview' },
  { kind: 'failed' },
  { kind: 'overdueActions' },
  { kind: 'glossary', adminOnly: true },
]

type Profile = Pick<User, 'fullName' | 'email' | 'photo'>
const profileOf = ({ fullName, email, photo }: User): Profile => ({ fullName, email, photo })
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

/**
 * 15 · Settings — route /settings, pour tous les utilisateurs.
 * Profil, langue, notifications et réglages d'enregistrement (RGPD).
 * Comme dans le Figma, les cartes sont visibles ensemble : les onglets mènent à leur carte (#language…).
 * Tout est un brouillon jusqu'à « Enregistrer », sauf la langue, appliquée tout de suite.
 */
export default function SettingsPage() {
  const { user } = useAuth()
  return user && <SettingsForm key={user.id} user={user} />
}

function SettingsForm({ user }: { user: User }) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const auth = useAuth()
  const updateUser = useUpdateUser()
  const saveSettings = useSaveSettings()
  const { hash, key: navigationKey } = useLocation()

  const [saved, setSaved] = useState(() => ({ profile: profileOf(user), settings: readSettings(user.id) }))
  const [profile, setProfile] = useState(saved.profile)
  const [settings, setSettings] = useState(saved.settings)
  const [errors, setErrors] = useState<Partial<Record<'fullName' | 'email' | 'photo', string>>>({})
  const [changingPassword, setChangingPassword] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const busy = updateUser.isPending || saveSettings.isPending
  const dirty = !same(profile, saved.profile) || !same(settings, saved.settings)
  const target = SECTIONS.find((s) => `#${s}` === hash)
  const language: Language = i18n.language.startsWith('en') ? 'en' : 'fr'

  // Un onglet (ou le lien de la cloche) amène à sa carte, y compris pour le clavier
  useEffect(() => {
    if (!target) return
    const card = document.getElementById(target)
    card?.scrollIntoView({ block: 'start' })
    card?.focus({ preventScroll: true })
  }, [target, navigationKey])

  // Quitter l'écran avec des changements non enregistrés demande une confirmation
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && currentLocation.pathname !== nextLocation.pathname)

  const changeProfile = (patch: Partial<Profile>) => {
    setProfile((p) => ({ ...p, ...patch }))
    setErrors((e) => {
      const next = { ...e }
      for (const k of Object.keys(patch) as (keyof Profile)[]) delete next[k]
      return next
    })
  }
  const changeSettings = (patch: Partial<UserSettings>) => setSettings((s) => ({ ...s, ...patch }))

  const pickPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // permet de choisir à nouveau le même fichier
    if (!file) return
    try {
      changeProfile({ photo: await squarePhoto(file) })
    } catch {
      setErrors((x) => ({ ...x, photo: t('settings.profile.errors.photo') }))
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const next: Profile = { ...profile, fullName: profile.fullName.trim(), email: profile.email.trim() }
    const found: typeof errors = {}
    if (!next.fullName) found.fullName = t('settings.profile.errors.fullName')
    if (!EMAIL_PATTERN.test(next.email)) found.email = t('settings.profile.errors.email')
    setErrors(found)
    if (found.fullName || found.email) {
      document.getElementById(found.fullName ? 'settings-name' : 'settings-email')?.focus()
      return
    }
    try {
      if (!same(next, saved.profile)) {
        await updateUser.mutateAsync({ id: user.id, actorId: user.id, changes: next })
        auth.update({ ...user, ...next })
      }
      await saveSettings.mutateAsync({ userId: user.id, settings })
      setProfile(next)
      setSaved({ profile: next, settings })
      toast.success(t('settings.saved'))
    } catch (error) {
      if (error instanceof UserRuleError && error.code === 'emailTaken') {
        setErrors({ email: t('settings.profile.errors.emailTaken') })
        document.getElementById('settings-email')?.focus()
      } else toast.error(t('settings.error'))
    }
  }

  return (
    <>
      <form onSubmit={(e) => void submit(e)} noValidate className="flex flex-col gap-5">
        <PageHeader
          title={t('pages.settings.title')}
          description={t('settings.description')}
          actions={
            <Button type="submit" disabled={!dirty || busy}>
              <Check aria-hidden />
              {t('settings.save')}
            </Button>
          }
        />

        <nav aria-label={t('settings.sections')} className="flex gap-5 overflow-x-auto border-b border-border">
          {SECTIONS.map((s) => {
            const active = s === (target ?? 'profile')
            return (
              <Link
                key={s}
                to={`#${s}`}
                replace
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'shrink-0 border-b-2 px-1 py-2.5 text-body font-semibold',
                  active ? 'border-primary text-primary' : 'border-transparent text-text-muted hover:text-text',
                )}
              >
                {t(`settings.tabs.${s}`)}
              </Link>
            )
          })}
        </nav>

        <div className="grid items-start gap-5 lg:grid-cols-2 lg:gap-6">
          <div className="flex min-w-0 flex-col gap-5">
            <SectionCard id="profile" title={t('settings.tabs.profile')} targeted={target === 'profile'}>
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-3.5">
                  <Avatar name={profile.fullName} src={profile.photo} size="lg" />
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void pickPhoto(e)}
                    className="hidden"
                    tabIndex={-1}
                    aria-hidden
                  />
                  <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                    {t('settings.profile.changePhoto')}
                  </Button>
                  {profile.photo && (
                    <Button variant="ghost" size="sm" onClick={() => changeProfile({ photo: undefined })}>
                      {t('settings.profile.removePhoto')}
                    </Button>
                  )}
                </div>
                {errors.photo && (
                  <p role="alert" className="flex items-center gap-1.5 text-small text-error">
                    <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
                    {errors.photo}
                  </p>
                )}
              </div>
              <Field id="settings-name" label={t('settings.profile.fullName')} error={errors.fullName}>
                <Input value={profile.fullName} onChange={(e) => changeProfile({ fullName: e.target.value })} autoComplete="name" />
              </Field>
              <Field id="settings-email" label={t('settings.profile.email')} error={errors.email}>
                <Input
                  type="email"
                  value={profile.email}
                  onChange={(e) => changeProfile({ email: e.target.value })}
                  autoComplete="email"
                />
              </Field>
              <Field id="settings-role" label={t('settings.profile.role')} hint={t('settings.profile.roleHint')}>
                <Input value={t(`roles.${user.role}`)} disabled />
              </Field>
              <Button variant="secondary" className="self-start" onClick={() => setChangingPassword(true)}>
                <ShieldCheck aria-hidden />
                {t('settings.password.title')}
              </Button>
            </SectionCard>

            <SectionCard
              id="notifications"
              title={t('settings.tabs.notifications')}
              text={t('settings.notifications.text')}
              targeted={target === 'notifications'}
            >
              {NOTIFICATIONS.filter((n) => !n.adminOnly || user.role === 'admin').map(({ kind }) => (
                <Toggle
                  key={kind}
                  id={`notify-${kind}`}
                  title={t(`settings.notifications.${kind}.title`)}
                  text={t(`settings.notifications.${kind}.text`)}
                  checked={settings.notifications[kind]}
                  onChange={(v) => changeSettings({ notifications: { ...settings.notifications, [kind]: v } })}
                />
              ))}
            </SectionCard>
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            <SectionCard
              id="language"
              title={t('settings.language.title')}
              text={t('settings.language.text')}
              targeted={target === 'language'}
            >
              <Segmented
                name="settings-language"
                legend={t('settings.language.title')}
                value={language}
                options={[
                  { value: 'fr', label: 'Français', icon: Globe },
                  { value: 'en', label: 'English', icon: Globe },
                ]}
                onChange={(lng) => void i18n.changeLanguage(lng)}
              />
            </SectionCard>

            <SectionCard id="recording" title={t('settings.recording.title')} targeted={target === 'recording'}>
              <Toggle
                id="settings-aiDraft"
                title={t('settings.recording.aiDraft.title')}
                text={t('settings.recording.aiDraft.text')}
                checked={settings.aiDraft}
                onChange={(aiDraft) => changeSettings({ aiDraft })}
              />
              <Toggle
                id="settings-askConsent"
                title={t('settings.recording.askConsent.title')}
                text={t('settings.recording.askConsent.text')}
                checked={settings.askConsent}
                onChange={(askConsent) => changeSettings({ askConsent })}
              />
              {!settings.askConsent && (
                <p role="status" className="flex items-start gap-2 rounded-field bg-warning-bg px-3 py-2 text-small text-text">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
                  {t('settings.recording.askConsent.warning')}
                </p>
              )}
              <Toggle
                id="settings-deleteAudio"
                title={t('settings.recording.deleteAudio.title')}
                text={t('settings.recording.deleteAudio.text')}
                checked={settings.deleteAudioAfterValidation}
                onChange={(deleteAudioAfterValidation) => changeSettings({ deleteAudioAfterValidation })}
              />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="settings-retention">{t('settings.recording.keepFor')}</Label>
                <Select
                  value={String(settings.keepRecordingsMonths)}
                  onValueChange={(v) => changeSettings({ keepRecordingsMonths: Number(v) })}
                >
                  <SelectTrigger id="settings-retention">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RETENTION_MONTHS.map((m) => (
                      <SelectItem key={m} value={String(m)}>
                        {t('settings.recording.months', { count: m })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </SectionCard>
          </div>
        </div>
      </form>

      {/* Hors du formulaire : valider une fenêtre ne doit pas enregistrer toute la page */}
      {changingPassword && <PasswordDialog userId={user.id} onClose={() => setChangingPassword(false)} />}
      {blocker.state === 'blocked' && (
        <Dialog open onOpenChange={(open) => !open && blocker.reset()}>
          <DialogContent closeLabel={t('common.close')} className="max-w-md">
            <DialogHeader>
              <DialogTitle>{t('settings.leave.title')}</DialogTitle>
              <DialogDescription>{t('settings.leave.text')}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="secondary" onClick={() => blocker.reset()}>
                {t('settings.leave.stay')}
              </Button>
              <Button variant="danger" onClick={() => blocker.proceed()}>
                {t('settings.leave.confirm')}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}

/** Carte d'une section ; `targeted` : on vient d'y arriver par son onglet (contour bleu). */
function SectionCard({
  id,
  title,
  text,
  targeted,
  children,
}: {
  id: Section
  title: string
  text?: string
  targeted: boolean
  children: ReactNode
}) {
  return (
    <Card
      id={id}
      role="region"
      aria-labelledby={`${id}-title`}
      tabIndex={-1}
      className={cn('flex scroll-mt-4 flex-col gap-4 p-5 outline-none', targeted && 'border-primary')}
    >
      <div>
        <h2 id={`${id}-title`} className="text-h3 text-text">
          {title}
        </h2>
        {text && <p className="mt-1 text-small text-text-muted">{text}</p>}
      </div>
      {children}
    </Card>
  )
}

/** Interrupteur avec son titre et son explication. */
function Toggle({
  id,
  title,
  text,
  checked,
  onChange,
}: {
  id: string
  title: string
  text: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-start gap-3">
      <Switch id={id} checked={checked} onCheckedChange={onChange} aria-describedby={`${id}-desc`} />
      <div className="min-w-0">
        <label htmlFor={id} className="cursor-pointer text-body font-semibold text-text">
          {title}
        </label>
        <p id={`${id}-desc`} className="text-small text-text-muted">
          {text}
        </p>
      </div>
    </div>
  )
}
