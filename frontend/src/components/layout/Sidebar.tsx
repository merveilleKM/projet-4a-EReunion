import {
  BarChart3,
  BookA,
  FileText,
  ListChecks,
  LogOut,
  Mic,
  Search,
  Settings,
  Users,
  Video,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '@/app/auth-context'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Logo } from './Logo'

interface NavEntry {
  to: string
  labelKey: string
  icon: LucideIcon
  adminOnly?: boolean
}

// Navigation principale (ordre du Figma). Synthèses et Dashboard : acteur Admin dans la matrice.
const mainNav: NavEntry[] = [
  { to: '/meetings', labelKey: 'nav.meetings', icon: Video },
  { to: '/search', labelKey: 'nav.search', icon: Search },
  { to: '/actions', labelKey: 'nav.actions', icon: ListChecks },
  { to: '/syntheses', labelKey: 'nav.syntheses', icon: FileText, adminOnly: true },
  { to: '/dashboard', labelKey: 'nav.dashboard', icon: BarChart3, adminOnly: true },
]

const adminNav: NavEntry[] = [
  { to: '/admin/users', labelKey: 'nav.users', icon: Users },
  { to: '/admin/glossary', labelKey: 'nav.glossary', icon: BookA },
]

/** Élément de navigation (Figma › Sidebar item) : actif = fond bleu clair + texte bleu. */
function SidebarItem({ entry, onNavigate }: { entry: NavEntry; onNavigate?: () => void }) {
  const { t } = useTranslation()
  const Icon = entry.icon
  return (
    <NavLink
      to={entry.to}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'flex h-10 items-center gap-3 rounded-field px-3 text-body transition-colors',
          isActive
            ? 'bg-primary-light font-semibold text-primary'
            : 'text-text-muted hover:bg-neutral-bg hover:text-text',
        )
      }
    >
      <Icon className="size-5 shrink-0" aria-hidden />
      {t(entry.labelKey)}
    </NavLink>
  )
}

/**
 * Barre latérale 240 px (Figma › Components › Sidebar).
 * La section Administration n'est affichée qu'aux administrateurs.
 * onNavigate sert à refermer le menu mobile après un clic.
 */
export function Sidebar({ onNavigate, className }: { onNavigate?: () => void; className?: string }) {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const isAdmin = user?.role === 'admin'

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside className={cn('flex h-full w-60 flex-col gap-1 border-r border-border bg-surface p-4', className)}>
      <div className="px-2 pb-4">
        <Link to="/meetings" onClick={onNavigate} aria-label={t('nav.meetings')}>
          <Logo />
        </Link>
      </div>

      {/* Rouge = enregistrement en direct (charte) */}
      <Button asChild variant="record" className="w-full px-2">
        <Link to="/meetings/new" onClick={onNavigate}>
          <Mic aria-hidden />
          {t('nav.startRecording')}
        </Link>
      </Button>

      <nav aria-label={t('nav.main')} className="mt-3 flex flex-1 flex-col gap-1">
        {mainNav
          .filter((entry) => !entry.adminOnly || isAdmin)
          .map((entry) => (
            <SidebarItem key={entry.to} entry={entry} onNavigate={onNavigate} />
          ))}

        {isAdmin && (
          <>
            <p className="mt-4 px-3 py-1 text-caption uppercase text-text-placeholder">
              {t('nav.administration')}
            </p>
            {adminNav.map((entry) => (
              <SidebarItem key={entry.to} entry={entry} onNavigate={onNavigate} />
            ))}
          </>
        )}

        <div className="mt-auto">
          <SidebarItem entry={{ to: '/settings', labelKey: 'nav.settings', icon: Settings }} onNavigate={onNavigate} />
        </div>
      </nav>

      {user && (
        <div className="flex items-center gap-2.5 border-t border-border px-2 pb-1 pt-4">
          {/* Le compte ouvre le profil (écran 15) ; la déconnexion reste un bouton à part */}
          <Link
            to="/settings#profile"
            onClick={onNavigate}
            title={t('nav.profile')}
            className="-mx-1 flex min-w-0 flex-1 items-center gap-2.5 rounded-field p-1 transition-colors hover:bg-neutral-bg"
          >
            <Avatar name={user.fullName} src={user.photo} />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-body font-semibold text-text">{user.fullName}</span>
              <span className="text-small text-text-muted">{t(`roles.${user.role}`)}</span>
            </span>
          </Link>
          <Button variant="ghost" size="icon-sm" onClick={handleLogout} aria-label={t('nav.logout')} className="text-text-muted">
            <LogOut aria-hidden />
          </Button>
        </div>
      )}
    </aside>
  )
}
