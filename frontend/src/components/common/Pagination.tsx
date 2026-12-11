import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

/** Pagination (Figma › Meetings) : boutons 32 px, page courante en bleu plein. */
export function Pagination({
  page,
  pageCount,
  onPageChange,
}: {
  page: number
  pageCount: number
  onPageChange: (page: number) => void
}) {
  const { t } = useTranslation()
  if (pageCount <= 1) return null

  const base =
    'flex size-8 cursor-pointer items-center justify-center rounded-field border text-body font-semibold disabled:cursor-not-allowed disabled:opacity-45'

  return (
    <nav aria-label={t('pagination.label')} className="flex items-center gap-2">
      <button
        type="button"
        className={cn(base, 'border-border bg-surface text-text hover:bg-neutral-bg')}
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label={t('pagination.previous')}
      >
        <ChevronLeft className="size-4" aria-hidden />
      </button>
      {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onPageChange(n)}
          aria-current={n === page ? 'page' : undefined}
          aria-label={t('pagination.page', { n })}
          className={cn(
            base,
            n === page
              ? 'border-primary bg-primary text-surface'
              : 'border-border bg-surface text-text hover:bg-neutral-bg',
          )}
        >
          {n}
        </button>
      ))}
      <button
        type="button"
        className={cn(base, 'border-border bg-surface text-text hover:bg-neutral-bg')}
        onClick={() => onPageChange(page + 1)}
        disabled={page >= pageCount}
        aria-label={t('pagination.next')}
      >
        <ChevronRight className="size-4" aria-hidden />
      </button>
    </nav>
  )
}
