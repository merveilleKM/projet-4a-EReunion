import { BarChart3 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import type { DashboardData } from '@/api/dashboard'
import { useDashboard } from '@/api/hooks/useDashboard'
import type { ThemeKey } from '@/api/types'
import { PageHeader } from '@/components/common/PageHeader'
import { StatCard } from '@/components/common/StatCard'
import { THEME_KEYS } from '@/components/meeting/themes'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatDuration, formatShortDate } from '@/lib/format'
import { PERIOD_KEYS, type Period } from '@/lib/period'
import { cn } from '@/lib/utils'
import { TalkTimeCard } from './TalkTimeCard'
import { ThemesCard } from './ThemesCard'
import { ThemeTrendCard } from './ThemeTrendCard'
import { WordsCard } from './WordsCard'

const ALL = 'all'
/** Comme le Figma : les 3 derniers mois. */
const DEFAULT_PERIOD: Period = '3m'
const DEFAULT_THEME: ThemeKey = 'budget'

/**
 * 12 · Dashboard — route /dashboard, réservée à l'administrateur (UC7).
 * Temps de parole, thèmes et tendances, calculés uniquement sur les blocs validés.
 * Période, réunion et thème suivi sont gardés dans l'URL.
 */
export default function DashboardPage() {
  const { t, i18n } = useTranslation()
  const [params, setParams] = useSearchParams()
  const period = PERIOD_KEYS.find((p) => p === params.get('period')) ?? DEFAULT_PERIOD
  const meetingId = params.get('meeting')
  const dashboard = useDashboard({ period, meetingId })
  const data = dashboard.data

  const update = (changes: Record<string, string | null>) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const [key, value] of Object.entries(changes)) {
        if (value === null) next.delete(key)
        else next.set(key, value)
      }
      return next
    })

  // Thème suivi : celui de l'URL, sinon Budget, sinon le plus présent
  const trendThemes = THEME_KEYS.filter((k) => (data?.trend[k]?.length ?? 0) > 0)
  const wanted = THEME_KEYS.find((k) => k === params.get('theme'))
  const theme =
    (wanted && trendThemes.includes(wanted) ? wanted : undefined) ??
    (trendThemes.includes(DEFAULT_THEME) ? DEFAULT_THEME : undefined) ??
    [...(data?.themes ?? [])].sort((a, b) => b.sec - a.sec)[0]?.theme

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={t('pages.dashboard.title')}
        description={t('dashboard.description')}
        badge={<Badge variant="neutral">{t('dashboard.validatedOnly')}</Badge>}
        actions={
          <>
            {/* Changer de période remet « Toutes les réunions » : la réunion choisie pourrait en sortir */}
            <Select value={period} onValueChange={(v) => update({ period: v === DEFAULT_PERIOD ? null : v, meeting: null })}>
              <SelectTrigger className="h-8 w-[170px] text-small" aria-label={t('dashboard.filters.period')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PERIOD_KEYS.map((p) => (
                  <SelectItem key={p} value={p}>
                    {t(`meetings.filters.periods.${p}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={meetingId ?? ALL} onValueChange={(v) => update({ meeting: v === ALL ? null : v })}>
              <SelectTrigger className="h-8 w-[200px] text-small" aria-label={t('dashboard.filters.meeting')}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>{t('dashboard.filters.allMeetings')}</SelectItem>
                {(data?.meetings ?? []).map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.title} · {formatShortDate(m.startsAt, i18n.language)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
      />

      {dashboard.isError ? (
        <Empty title={t('dashboard.loadError')}>
          <Button variant="secondary" onClick={() => void dashboard.refetch()}>
            {t('meetings.retry')}
          </Button>
        </Empty>
      ) : !data ? (
        <Skeleton label={t('dashboard.loading')} />
      ) : data.meetingCount === 0 ? (
        <Empty title={t('dashboard.empty.title')} text={t('dashboard.empty.text')}>
          {period !== ALL && (
            <Button variant="secondary" onClick={() => update({ period: ALL, meeting: null })}>
              {t('dashboard.empty.allDates')}
            </Button>
          )}
        </Empty>
      ) : (
        <div
          className={cn('flex flex-col gap-5 transition-opacity', dashboard.isPlaceholderData && 'opacity-60')}
          aria-busy={dashboard.isPlaceholderData}
        >
          <Stats data={data} />
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
            <TalkTimeCard rows={data.talk} />
            <ThemesCard themes={data.themes} totalSec={data.analysedSec} />
          </div>
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_520px]">
            <WordsCard words={data.words} />
            <ThemeTrendCard
              theme={theme}
              themes={trendThemes}
              points={(theme && data.trend[theme]) || []}
              onThemeChange={(k) => update({ theme: k === DEFAULT_THEME ? null : k })}
            />
          </div>
        </div>
      )}
    </div>
  )
}

/** Les 4 cartes chiffrées. L'évolution compare à la période précédente de même durée. */
function Stats({ data }: { data: DashboardData }) {
  const { t } = useTranslation()
  const prev = data.previous
  const signed = (diff: number, text: string) => `${diff >= 0 ? '+' : '−'}${text}`
  const meetingsDiff = prev && data.meetingCount - prev.meetingCount
  const hoursDiff = prev && data.analysedSec - prev.analysedSec

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard
        label={t('dashboard.stats.meetings')}
        value={data.meetingCount}
        delta={
          meetingsDiff === null
            ? t('dashboard.stats.withValidated')
            : t('dashboard.stats.vsPrevious', { value: signed(meetingsDiff, String(Math.abs(meetingsDiff))) })
        }
        deltaTone={meetingsDiff ? (meetingsDiff > 0 ? 'positive' : 'neutral') : 'neutral'}
      />
      <StatCard
        label={t('dashboard.stats.hours')}
        value={formatDuration(data.analysedSec)}
        delta={
          hoursDiff === null
            ? t('dashboard.stats.perMeeting', { value: formatDuration(data.analysedSec / data.meetingCount) })
            : t('dashboard.stats.vsPrevious', { value: signed(hoursDiff, formatDuration(Math.abs(hoursDiff))) })
        }
        deltaTone={hoursDiff ? (hoursDiff > 0 ? 'positive' : 'neutral') : 'neutral'}
      />
      <StatCard
        label={t('dashboard.stats.speakers')}
        value={data.speakerCount}
        delta={prev ? t('dashboard.stats.newSpeakers', { count: prev.newSpeakers }) : t('dashboard.stats.identified')}
        deltaTone={prev && prev.newSpeakers > 0 ? 'positive' : 'neutral'}
      />
      <StatCard
        label={t('dashboard.stats.openActions')}
        value={data.openActions}
        delta={t('dashboard.stats.overdue', { count: data.overdueActions })}
        deltaTone={data.overdueActions > 0 ? 'negative' : 'positive'}
      />
    </div>
  )
}

function Skeleton({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label={label}>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[120px] animate-pulse rounded-card bg-border/60" />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="h-[260px] animate-pulse rounded-card bg-border/60" />
        <div className="h-[260px] animate-pulse rounded-card bg-border/60" />
      </div>
    </div>
  )
}

function Empty({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
      <BarChart3 className="size-8 text-text-placeholder" aria-hidden />
      <p className="text-h3 text-text">{title}</p>
      {text && <p className="max-w-md text-small text-text-muted">{text}</p>}
      {children && <div className="mt-2">{children}</div>}
    </div>
  )
}
