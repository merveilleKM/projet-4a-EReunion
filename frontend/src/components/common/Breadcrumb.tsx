import { ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'

/** Fil d'Ariane « Réunions › titre » (écrans 04 et 07). */
export function Breadcrumb({ current }: { current: string }) {
  const { t } = useTranslation()
  return (
    <nav aria-label={t('ready.breadcrumb')}>
      <ol className="flex items-center gap-1.5 text-small">
        <li>
          <Link to="/meetings" className="text-text-muted hover:text-text hover:underline">
            {t('pages.meetings.title')}
          </Link>
        </li>
        <li aria-hidden>
          <ChevronRight className="size-3.5 text-text-muted" />
        </li>
        <li className="truncate text-text" aria-current="page">
          {current}
        </li>
      </ol>
    </nav>
  )
}
