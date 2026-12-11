import { ChevronDown, Globe } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LANGUAGES } from '@/i18n'
import { cn } from '@/lib/utils'

const LANGUAGE_NAMES: Record<(typeof LANGUAGES)[number], string> = { fr: 'Français', en: 'English' }

/**
 * Choix de la langue FR / EN.
 * - topbar : bouton encadré avec le code « FR » (Figma › Topbar)
 * - inline : texte discret avec le nom complet « Français » (Figma › Sign in)
 */
export function LanguageSwitcher({ variant = 'topbar' }: { variant?: 'topbar' | 'inline' }) {
  const { t, i18n } = useTranslation()
  const current = i18n.language.startsWith('en') ? 'en' : 'fr'
  const inline = variant === 'inline'

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('topbar.language')}
        className={cn(
          'flex cursor-pointer items-center text-text-muted',
          inline
            ? 'gap-1.5 rounded-field px-1 text-small hover:text-text'
            : 'h-8 gap-1.5 rounded-field border border-border px-2.5 text-body font-semibold hover:bg-neutral-bg',
        )}
      >
        <Globe className={inline ? 'size-3.5' : 'size-4'} aria-hidden />
        {inline ? LANGUAGE_NAMES[current] : current.toUpperCase()}
        <ChevronDown className={inline ? 'size-3' : 'size-3.5'} aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align={inline ? 'center' : 'end'}>
        <DropdownMenuRadioGroup value={current} onValueChange={(lng) => void i18n.changeLanguage(lng)}>
          {LANGUAGES.map((lng) => (
            <DropdownMenuRadioItem key={lng} value={lng}>
              {LANGUAGE_NAMES[lng]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
