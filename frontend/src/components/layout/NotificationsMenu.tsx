import { AlertTriangle, Bell, BookA, Clock, FileText, Settings, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate } from 'react-router-dom'
import { useNotifications } from '@/api/hooks/useNotifications'
import { readSeen, saveSeen } from '@/api/notifications'
import type { NotificationKind, User } from '@/api/types'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

const KIND_ICON: Record<NotificationKind, { icon: LucideIcon; box: string }> = {
  toReview: { icon: FileText, box: 'bg-info-bg text-info' },
  failed: { icon: AlertTriangle, box: 'bg-error-bg text-error' },
  overdueActions: { icon: Clock, box: 'bg-warning-bg text-warning' },
  glossary: { icon: BookA, box: 'bg-ai-bg text-ai' },
}

/**
 * Cloche de la barre du haut : ce qui attend l'utilisateur, avec un lien vers l'écran concerné.
 * La pastille compte les nouveautés ; ouvrir le menu les marque comme vues.
 */
export function NotificationsMenu({ user }: { user: User }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { data, isError } = useNotifications(user, pathname)
  const [seen, setSeen] = useState(() => readSeen(user.id))
  const unseen = (data ?? []).filter((n) => !seen.includes(n.id)).length

  const onOpenChange = (open: boolean) => {
    if (!open || !data) return
    const ids = data.map((n) => n.id)
    setSeen(ids)
    saveSeen(user.id, ids)
  }

  return (
    <DropdownMenu onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative size-9 text-text-muted"
          aria-label={unseen > 0 ? t('notifications.labelNew', { count: unseen }) : t('topbar.notifications')}
        >
          <Bell className="size-5!" aria-hidden />
          {unseen > 0 && (
            <span
              className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-surface"
              aria-hidden
            >
              {unseen > 9 ? '9+' : unseen}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" collisionPadding={12} className="w-[min(360px,calc(100vw-24px))]">
        <p className="px-2 py-1.5 text-h3 text-text">{t('topbar.notifications')}</p>
        <div className="max-h-[360px] overflow-y-auto">
          {!data || data.length === 0 ? (
            <p className="px-2 py-6 text-center text-small text-text-muted">
              {t(isError ? 'notifications.error' : data ? 'notifications.empty' : 'notifications.loading')}
            </p>
          ) : (
            data.map((n) => {
              const { icon: Icon, box } = KIND_ICON[n.kind]
              return (
                <DropdownMenuItem key={n.id} onSelect={() => navigate(n.href)} className="items-start gap-2.5 py-2">
                  <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-field', box)}>
                    <Icon aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="line-clamp-2 text-body font-semibold text-text">{n.subject}</span>
                    <span className="block text-small text-text-muted">
                      {t(`notifications.kinds.${n.kind}`, { count: n.count ?? 0 })}
                    </span>
                  </span>
                </DropdownMenuItem>
              )
            })
          )}
        </div>
        <div className="mt-1 border-t border-border pt-1">
          <DropdownMenuItem onSelect={() => navigate('/settings#notifications')} className="text-small text-text-muted">
            <Settings aria-hidden />
            {t('notifications.manage')}
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
