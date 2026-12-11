import { History, List, Search, SearchX, Sparkles, type LucideIcon } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { useKnownParticipants } from '@/api/hooks/useMeetings'
import { useSearch, useSearchableMeetings } from '@/api/hooks/useSearch'
import type { SearchFilters, SearchMode } from '@/api/search'
import type { ThemeKey } from '@/api/types'
import { PageHeader } from '@/components/common/PageHeader'
import { Segmented } from '@/components/common/Segmented'
import { THEME_KEYS } from '@/components/meeting/themes'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { PERIOD_KEYS, type Period } from '@/lib/period'
import { addRecentSearch, readRecentSearches, saveRecentSearches } from '@/lib/recentSearches'
import { cn } from '@/lib/utils'
import { SearchResultCard } from './SearchResultCard'

const ALL = 'all'
const MODES: { value: SearchMode; icon: LucideIcon }[] = [
  { value: 'notion', icon: Search },
  { value: 'keyword', icon: List },
]

/**
 * 09 · Search — route /search (UC5, US5).
 * Recherche dans tous les comptes rendus : par mot-clé, ou aussi par le sens
 * (« notions » : la même idée dite avec d'autres mots, marquée en violet = IA).
 * La recherche et les filtres sont dans l'URL : la barre du haut (Ctrl K) y mène avec ?q=.
 */
export default function SearchPage() {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const [recent, setRecent] = useState(readRecentSearches)

  const filters: SearchFilters = {
    q: params.get('q') ?? '',
    mode: params.get('mode') === 'keyword' ? 'keyword' : 'notion',
    speaker: params.get('speaker') ?? undefined,
    theme: (params.get('theme') as ThemeKey | null) ?? undefined,
    period: (params.get('period') ?? ALL) as Period,
    meetingId: params.get('meeting') ?? undefined,
  }
  const hasFilters = Boolean(filters.speaker || filters.theme || filters.meetingId || filters.period !== ALL)
  const search = useSearch(filters)
  const meetings = useSearchableMeetings()
  const knownParticipants = useKnownParticipants()

  /** Modifie un paramètre de l'URL (valeur par défaut = paramètre retiré). */
  const setParam = (key: string, value: string | undefined, defaultValue = ALL) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (!value || value === defaultValue) next.delete(key)
      else next.set(key, value)
      return next
    })

  const run = (q: string) => {
    const query = q.trim()
    setParam('q', query, '')
    if (query) setRecent(addRecentSearch(query))
  }

  const clearFilters = () =>
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const key of ['speaker', 'theme', 'period', 'meeting']) next.delete(key)
      return next
    })

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t('pages.search.title')} description={t('search.description')} />

      {/* key : la saisie repart de l'URL quand la recherche change ailleurs (Ctrl K, notion, historique) */}
      <SearchBar key={filters.q} initial={filters.q} mode={filters.mode} onSubmit={run} onModeChange={(m) => setParam('mode', m, 'notion')} />

      <div role="group" aria-label={t('search.filters.label')} className="flex flex-wrap items-center gap-3">
        <FilterSelect
          label={t('search.filters.speaker')}
          value={filters.speaker ?? ALL}
          onChange={(v) => setParam('speaker', v)}
          className="w-[170px]"
          options={[
            { value: ALL, label: t('search.filters.allSpeakers') },
            ...(knownParticipants.data ?? []).map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
        <FilterSelect
          label={t('search.filters.theme')}
          value={filters.theme ?? ALL}
          onChange={(v) => setParam('theme', v)}
          className="w-[150px]"
          options={[
            { value: ALL, label: t('search.filters.allThemes') },
            ...THEME_KEYS.map((k) => ({ value: k, label: t(`themes.${k}`) })),
          ]}
        />
        <FilterSelect
          label={t('meetings.filters.period')}
          value={filters.period}
          onChange={(v) => setParam('period', v)}
          className="w-[160px]"
          options={PERIOD_KEYS.map((p) => ({ value: p, label: t(`meetings.filters.periods.${p}`) }))}
        />
        <FilterSelect
          label={t('search.filters.meeting')}
          value={filters.meetingId ?? ALL}
          onChange={(v) => setParam('meeting', v)}
          className="w-[180px]"
          options={[
            { value: ALL, label: t('search.filters.allMeetings') },
            ...(meetings.data ?? []).map((m) => ({ value: m.id, label: m.title })),
          ]}
        />
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            {t('search.filters.clear')}
          </Button>
        )}
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section aria-label={t('search.results')} className="flex min-w-0 flex-col gap-3">
          <Results
            filters={filters}
            search={search}
            hasFilters={hasFilters}
            onClearFilters={clearFilters}
            onNotionMode={() => setParam('mode', 'notion', 'notion')}
          />
        </section>

        <aside className="flex min-w-0 flex-col gap-4">
          {filters.q && filters.mode === 'notion' && (
            <Card className="flex flex-col gap-2.5 p-5">
              <h2 className="text-h3 text-text">{t('search.notions.title')}</h2>
              {search.data && search.data.notions.length > 0 ? (
                <>
                  <p className="text-small text-text-muted">{t('search.notions.text')}</p>
                  <ul className="flex flex-wrap gap-2">
                    {search.data.notions.map((n) => (
                      <li key={n}>
                        <button
                          type="button"
                          onClick={() => run(n)}
                          className="inline-flex h-[22px] cursor-pointer items-center gap-1 rounded-full bg-ai-bg px-2 text-caption text-ai hover:ring-1 hover:ring-ai"
                        >
                          <Sparkles className="size-3" aria-hidden />
                          {n}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p className="text-small text-text-muted">{t('search.notions.none')}</p>
              )}
            </Card>
          )}

          <Card className="flex flex-col gap-2.5 p-5">
            <div className="flex items-center gap-2">
              <h2 className="mr-auto text-h3 text-text">{t('search.recent.title')}</h2>
              {recent.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="-mr-2 h-7 text-text-muted"
                  onClick={() => {
                    saveRecentSearches([])
                    setRecent([])
                  }}
                >
                  {t('search.recent.clear')}
                </Button>
              )}
            </div>
            {recent.length === 0 ? (
              <p className="text-small text-text-muted">{t('search.recent.none')}</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {recent.map((q) => (
                  <li key={q}>
                    <button
                      type="button"
                      onClick={() => run(q)}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-field py-1 text-left text-small text-text hover:text-primary"
                    >
                      <History className="size-3.5 shrink-0 text-text-muted" aria-hidden />
                      <span className="truncate">{q}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </aside>
      </div>
    </div>
  )
}

/** Barre de recherche (Figma › Search bar) : champ, choix du mode, bouton. */
function SearchBar({
  initial,
  mode,
  onSubmit,
  onModeChange,
}: {
  initial: string
  mode: SearchMode
  onSubmit: (q: string) => void
  onModeChange: (mode: SearchMode) => void
}) {
  const { t } = useTranslation()
  const [value, setValue] = useState(initial)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit(value)
  }

  return (
    <form
      role="search"
      onSubmit={submit}
      className="flex flex-wrap items-center gap-3 rounded-lg border-2 border-primary bg-surface p-2 pl-3.5 md:h-12 md:flex-nowrap md:py-0 md:pr-1"
    >
      <Search className="size-5 shrink-0 text-text-muted" aria-hidden />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={t('search.placeholder')}
        aria-label={t('search.label')}
        autoFocus={!initial}
        className="h-9 min-w-0 flex-1 bg-transparent text-body text-text outline-none placeholder:text-text-placeholder"
      />

      <Segmented
        name="search-mode"
        legend={t('search.mode.label')}
        value={mode}
        onChange={onModeChange}
        options={MODES.map((m) => ({ ...m, label: t(`search.mode.${m.value}`) }))}
        className="order-last w-full md:order-none md:w-[320px]"
      />

      <Button type="submit">{t('search.submit')}</Button>
    </form>
  )
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  className?: string
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className={cn('h-8 text-small', className)} aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Liste des résultats et ses états : pas encore de recherche, chargement, erreur, aucun résultat. */
function Results({
  filters,
  search,
  hasFilters,
  onClearFilters,
  onNotionMode,
}: {
  filters: SearchFilters
  search: ReturnType<typeof useSearch>
  hasFilters: boolean
  onClearFilters: () => void
  onNotionMode: () => void
}) {
  const { t } = useTranslation()

  if (!filters.q) {
    return (
      <Empty icon={<Search />} title={t('search.start.title')} text={t('search.start.text')} />
    )
  }

  if (search.isError) {
    return (
      <Empty icon={<SearchX />} title={t('search.error')}>
        <Button variant="secondary" onClick={() => void search.refetch()}>
          {t('meetings.retry')}
        </Button>
      </Empty>
    )
  }

  if (!search.data) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true" aria-label={t('search.loading')}>
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-36 animate-pulse rounded-card bg-border/60" />
        ))}
      </div>
    )
  }

  const { hits, exact, similar } = search.data
  const summary =
    filters.mode === 'notion'
      ? t('search.summary', { count: hits.length, exact, similar })
      : t('search.summaryKeyword', { count: hits.length })

  return (
    <>
      <p role="status" className="text-small text-text-muted">
        {summary}
      </p>
      {hits.length === 0 ? (
        <Empty icon={<SearchX />} title={t('search.none.title', { q: filters.q })} text={t('search.none.text')}>
          <div className="flex flex-wrap justify-center gap-2">
            {filters.mode === 'keyword' && (
              <Button variant="secondary" onClick={onNotionMode}>
                <Sparkles aria-hidden />
                {t('search.none.tryNotion')}
              </Button>
            )}
            {hasFilters && (
              <Button variant="secondary" onClick={onClearFilters}>
                {t('search.filters.clear')}
              </Button>
            )}
          </div>
        </Empty>
      ) : (
        <ol
          className={cn('flex flex-col gap-3 transition-opacity', search.isPlaceholderData && 'opacity-60')}
          aria-busy={search.isFetching}
        >
          {hits.map((hit) => (
            <li key={`${hit.meeting.id}-${hit.block.id}`}>
              <SearchResultCard hit={hit} />
            </li>
          ))}
        </ol>
      )}
    </>
  )
}

function Empty({
  icon,
  title,
  text,
  children,
}: {
  icon: ReactNode
  title: string
  text?: string
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-border-strong px-6 py-12 text-center">
      <span className="text-text-placeholder [&_svg]:size-8" aria-hidden>
        {icon}
      </span>
      <p className="text-h3 text-text">{title}</p>
      {text && <p className="max-w-md text-small text-text-muted">{text}</p>}
      {children && <div className="mt-2">{children}</div>}
    </div>
  )
}
