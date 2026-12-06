import { Bell, ChevronDown, Globe, Menu, Search } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/app/auth-context'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LANGUAGES } from '@/i18n'

/** Choix de la langue EN / FR (Figma › Topbar › Language). */
function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  const current = i18n.language.startsWith('en') ? 'en' : 'fr'
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('topbar.language')}
        className="flex h-8 cursor-pointer items-center gap-1.5 rounded-field border border-border px-2.5 text-body font-semibold text-text-muted hover:bg-neutral-bg"
      >
        <Globe className="size-4" aria-hidden />
        {current.toUpperCase()}
        <ChevronDown className="size-3.5" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={current} onValueChange={(lng) => void i18n.changeLanguage(lng)}>
          {LANGUAGES.map((lng) => (
            <DropdownMenuRadioItem key={lng} value={lng}>
              {lng === 'fr' ? 'Français' : 'English'}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * Barre du haut 64 px (Figma › Components › Topbar) :
 * recherche globale (raccourci Ctrl K), langue, notifications, compte.
 * Sur petit écran, un bouton « menu » ouvre la barre latérale.
 */
export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')

  // Ctrl K (ou Cmd K sur Mac) place le curseur dans la recherche globale
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // La recherche globale mène à l'écran Search (UC5) avec le mot-clé dans l'URL
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search')
  }

  return (
    <header className="flex h-16 shrink-0 items-center gap-4 border-b border-border bg-surface px-4 md:px-8">
      <Button variant="ghost" size="icon" className="text-text lg:hidden" onClick={onOpenMenu} aria-label={t('nav.openMenu')}>
        <Menu className="size-5!" aria-hidden />
      </Button>

      <form role="search" onSubmit={handleSubmit} className="w-full max-w-[420px]">
        <label htmlFor="global-search" className="sr-only">
          {t('topbar.searchLabel')}
        </label>
        <div className="flex h-[38px] items-center gap-2 rounded-field border border-border bg-background px-3 focus-within:border-primary focus-within:ring-1 focus-within:ring-inset focus-within:ring-primary">
          <Search className="size-4 shrink-0 text-text-placeholder" aria-hidden />
          <input
            ref={inputRef}
            id="global-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('topbar.searchPlaceholder')}
            className="min-w-0 flex-1 bg-transparent text-body text-text outline-none placeholder:text-text-placeholder"
          />
          <kbd className="hidden rounded-[4px] border border-border px-1.5 py-0.5 font-mono text-caption font-normal text-text-placeholder sm:inline">
            Ctrl K
          </kbd>
        </div>
      </form>

      <div className="ml-auto flex items-center gap-4">
        <LanguageSwitcher />
        <Button variant="ghost" size="icon" className="hidden size-9 text-text-muted sm:inline-flex" aria-label={t('topbar.notifications')}>
          <Bell className="size-5!" aria-hidden />
        </Button>
        {user && <Avatar name={user.fullName} className="hidden sm:inline-flex" />}
      </div>
    </header>
  )
}
