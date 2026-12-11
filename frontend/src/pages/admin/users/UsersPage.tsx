import { Check, ChevronDown, Search, UserPlus, Users } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { useCancelInvite, useSetUserStatus, useUpdateUser, useUsers } from '@/api/hooks/useUsers'
import type { Role, User, UserStatus } from '@/api/types'
import { useAuth } from '@/app/auth-context'
import { PageHeader } from '@/components/common/PageHeader'
import { solidBg } from '@/components/meeting/colors'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import { formatDateTime, formatShortDate, isWithinDays } from '@/lib/format'
import { cn } from '@/lib/utils'
import { UserDialog } from './UserDialog'

const ALL = 'all'
const ROLES: Role[] = ['admin', 'redacteur']
const STATUSES: UserStatus[] = ['active', 'invited', 'deactivated']
const STATUS_BADGE = { active: 'success', invited: 'warning', deactivated: 'neutral' } as const

/** Recherche sans accents ni majuscules : « lefevre » trouve « Lefèvre ». */
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Ce qui attend une confirmation : désactiver un compte ou annuler une invitation. */
type Pending = { kind: 'deactivate' | 'cancelInvite'; user: User }

/**
 * 13 · Users — route /admin/users, réservée à l'administrateur (UC9).
 * Comptes et rôles : inviter, modifier, changer le rôle, désactiver / réactiver.
 * Recherche et filtres gardés dans l'URL.
 */
export default function UsersPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const { user: me } = useAuth()
  const [params, setParams] = useSearchParams()
  const users = useUsers()
  const setStatus = useSetUserStatus()
  const [dialog, setDialog] = useState<{ user?: User } | null>(null)
  const [pending, setPending] = useState<Pending | null>(null)

  const q = params.get('q') ?? ''
  const role = ROLES.find((r) => r === params.get('role')) ?? ALL
  const status = STATUSES.find((s) => s === params.get('status')) ?? ALL

  const setParam = (key: string, value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (!value || value === ALL) next.delete(key)
        else next.set(key, value)
        return next
      },
      { replace: key === 'q' },
    )

  const needle = fold(q.trim())
  const rows = (users.data ?? []).filter(
    (u) =>
      (!needle || fold(`${u.fullName} ${u.email}`).includes(needle)) &&
      (role === ALL || u.role === role) &&
      (status === ALL || u.status === status),
  )

  const reactivate = (u: User) =>
    setStatus.mutate(
      { id: u.id, actorId: me?.id ?? '', status: 'active' },
      {
        onSuccess: () => toast.success(t('users.reactivated', { name: u.fullName })),
        onError: () => toast.error(t('users.error')),
      },
    )

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={t('pages.users.title')}
        description={t('users.description')}
        actions={
          <Button onClick={() => setDialog({})}>
            <UserPlus aria-hidden />
            {t('users.invite')}
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-8 w-full items-center gap-2 rounded-field border border-border-strong bg-surface px-3 focus-within:border-primary focus-within:ring-1 focus-within:ring-inset focus-within:ring-primary sm:w-[280px]">
          <Search className="size-3.5 shrink-0 text-text-placeholder" aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setParam('q', e.target.value)}
            placeholder={t('users.filters.search')}
            aria-label={t('users.filters.search')}
            className="min-w-0 flex-1 bg-transparent text-small text-text outline-none placeholder:text-text-placeholder"
          />
        </div>
        <Select value={role} onValueChange={(v) => setParam('role', v)}>
          <SelectTrigger className="h-8 w-[150px] text-small" aria-label={t('users.filters.role')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('users.filters.allRoles')}</SelectItem>
            {ROLES.map((r) => (
              <SelectItem key={r} value={r}>
                {t(`roles.${r}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(v) => setParam('status', v)}>
          <SelectTrigger className="h-8 w-[170px] text-small" aria-label={t('users.filters.status')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('users.filters.allStatuses')}</SelectItem>
            {STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {t(`users.status.${s}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {users.data && (
          <p className="text-small text-text-muted md:ml-auto" role="status">
            {t('users.count', { count: rows.length })}
          </p>
        )}
      </div>

      {users.isError ? (
        <Empty title={t('users.loadError')}>
          <Button variant="secondary" onClick={() => void users.refetch()}>
            {t('meetings.retry')}
          </Button>
        </Empty>
      ) : !users.data ? (
        <div className="h-80 animate-pulse rounded-card bg-border/60" aria-busy="true" aria-label={t('users.loading')} />
      ) : rows.length === 0 ? (
        <Empty title={t('users.empty.title')} text={t('users.empty.text')} />
      ) : (
        // relative : garde les textes sr-only dans la zone qui défile (sinon la page déborde sur mobile)
        <div className="relative overflow-x-auto rounded-card border border-border bg-surface">
          <table className="w-full min-w-[900px] text-left">
            <caption className="sr-only">{t('users.caption')}</caption>
            <thead className="border-b border-border bg-background">
              <tr className="h-10 text-caption uppercase text-text-muted">
                <th scope="col" className="px-4">{t('users.columns.user')}</th>
                <th scope="col" className="px-4">{t('users.columns.role')}</th>
                <th scope="col" className="px-4">{t('users.columns.status')}</th>
                <th scope="col" className="px-4">{t('users.columns.lastActive')}</th>
                <th scope="col" className="px-4">
                  <span className="sr-only">{t('users.columns.actions')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => {
                const isSelf = u.id === me?.id
                return (
                  <tr key={u.id} className="h-[68px] border-b border-border last:border-b-0">
                    <td className="px-4">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={u.fullName} colorClassName={solidBg[u.color]} />
                        <div className="flex min-w-0 flex-col">
                          <span className={cn('text-body font-semibold', u.status === 'deactivated' ? 'text-text-muted' : 'text-text')}>
                            {u.fullName}
                            {isSelf && <span className="font-normal text-text-muted"> ({t('users.you')})</span>}
                          </span>
                          <span className="truncate text-small text-text-muted">{u.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4">
                      <RoleMenu user={u} disabled={isSelf} />
                    </td>
                    <td className="px-4">
                      <Badge variant={STATUS_BADGE[u.status]}>{t(`users.status.${u.status}`)}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 text-small text-text-muted">
                      <LastActive user={u} isSelf={isSelf} />
                    </td>
                    <td className="px-4">
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-primary"
                          onClick={() => setDialog({ user: u })}
                          aria-label={t('users.actions.editLabel', { name: u.fullName })}
                        >
                          {t('users.actions.edit')}
                        </Button>
                        {u.status === 'active' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-primary"
                            onClick={() => setPending({ kind: 'deactivate', user: u })}
                            disabled={isSelf}
                            title={isSelf ? t('users.selfDeactivate') : undefined}
                            aria-label={t('users.actions.deactivateLabel', { name: u.fullName })}
                          >
                            {t('users.actions.deactivate')}
                          </Button>
                        )}
                        {u.status === 'deactivated' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-primary"
                            onClick={() => reactivate(u)}
                            disabled={setStatus.isPending}
                            aria-label={t('users.actions.reactivateLabel', { name: u.fullName })}
                          >
                            {t('users.actions.reactivate')}
                          </Button>
                        )}
                        {u.status === 'invited' && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-primary"
                            onClick={() => setPending({ kind: 'cancelInvite', user: u })}
                            aria-label={t('users.actions.cancelInviteLabel', { name: u.fullName })}
                          >
                            {t('users.actions.cancelInvite')}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {dialog && <UserDialog user={dialog.user} onClose={() => setDialog(null)} />}
      {pending && <ConfirmDialog pending={pending} onClose={() => setPending(null)} />}
    </div>
  )
}

/** « Maintenant » pour soi, date + heure si récent, sinon la date seule (comme le Figma). */
function LastActive({ user, isSelf }: { user: User; isSelf: boolean }) {
  const { t, i18n } = useTranslation()
  if (isSelf) return <>{t('users.now')}</>
  if (!user.lastActiveAt) return <span aria-label={t('users.never')}>—</span>
  return (
    <>
      {isWithinDays(user.lastActiveAt, 7)
        ? formatDateTime(user.lastActiveAt, i18n.language)
        : formatShortDate(user.lastActiveAt, i18n.language)}
    </>
  )
}

/** Badge de rôle cliquable (Figma : badge + chevron). On ne change pas son propre rôle. */
function RoleMenu({ user, disabled }: { user: User; disabled: boolean }) {
  const { t } = useTranslation()
  const toast = useToast()
  const { user: me } = useAuth()
  const update = useUpdateUser()
  const badge = <Badge variant={user.role === 'admin' ? 'info' : 'neutral'}>{t(`roles.${user.role}`)}</Badge>

  if (disabled) return <span title={t('users.dialog.selfRole')}>{badge}</span>

  const change = (role: Role) =>
    role !== user.role &&
    update.mutate(
      { id: user.id, actorId: me?.id ?? '', changes: { role } },
      {
        onSuccess: () => toast.success(t('users.roleChanged', { name: user.fullName, role: t(`roles.${role}`) })),
        onError: () => toast.error(t('users.error')),
      },
    )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="inline-flex cursor-pointer items-center gap-1 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-wait"
        aria-label={t('users.changeRole', { name: user.fullName, role: t(`roles.${user.role}`) })}
        disabled={update.isPending}
      >
        {badge}
        <ChevronDown className="size-3.5 text-text-muted" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        {ROLES.map((r) => (
          <DropdownMenuItem key={r} onSelect={() => change(r)}>
            <Check className={cn('size-4', r === user.role ? 'text-primary' : 'invisible')} aria-hidden />
            {t(`roles.${r}`)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Confirmation avant de couper un accès ou d'annuler une invitation. */
function ConfirmDialog({ pending, onClose }: { pending: Pending; onClose: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const { user: me } = useAuth()
  const setStatus = useSetUserStatus()
  const cancel = useCancelInvite()
  const { kind, user } = pending
  const busy = setStatus.isPending || cancel.isPending

  const options = {
    onSuccess: () => {
      toast.success(t(`users.confirm.${kind}.done`, { name: user.fullName }))
      onClose()
    },
    onError: () => toast.error(t('users.error')),
  }
  const confirm = () =>
    kind === 'deactivate'
      ? setStatus.mutate({ id: user.id, actorId: me?.id ?? '', status: 'deactivated' }, options)
      : cancel.mutate({ id: user.id }, options)

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent closeLabel={t('common.close')} className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t(`users.confirm.${kind}.title`, { name: user.fullName })}</DialogTitle>
          <DialogDescription>{t(`users.confirm.${kind}.text`, { email: user.email })}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            {t('users.dialog.cancel')}
          </Button>
          <Button variant="danger" onClick={confirm} disabled={busy}>
            {t(`users.confirm.${kind}.confirm`)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function Empty({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
      <Users className="size-8 text-text-placeholder" aria-hidden />
      <p className="text-h3 text-text">{title}</p>
      {text && <p className="max-w-md text-small text-text-muted">{text}</p>}
      {children && <div className="mt-2">{children}</div>}
    </div>
  )
}
