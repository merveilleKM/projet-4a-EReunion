import { FileText, LayoutGrid, Loader, Sparkles, Users, Video } from 'lucide-react'
import type { TFunction } from 'i18next'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '@/app/auth-context'
import { useKnownParticipants } from '@/api/hooks/useMeetings'
import { useSearchableMeetings } from '@/api/hooks/useSearch'
import { useGenerateSynthesis, useSaveSynthesis, useSynthesis, useValidateSynthesis } from '@/api/hooks/useSyntheses'
import type { SourceBlock, SynthesisData, SynthesisSelection } from '@/api/syntheses'
import type { SynthesisAxis } from '@/api/types'
import { PageHeader } from '@/components/common/PageHeader'
import { Segmented } from '@/components/common/Segmented'
import { BlockCard } from '@/components/meeting/BlockCard'
import { THEME_COLORS, THEME_KEYS } from '@/components/meeting/themes'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import { formatClock, formatDate, formatShortDate } from '@/lib/format'
import { plainText } from '@/lib/markdown'
import { PERIOD_KEYS, type Period } from '@/lib/period'
import { SynthesisCard } from './SynthesisCard'

const AXES: { value: SynthesisAxis; icon: typeof Video }[] = [
  { value: 'meeting', icon: Video },
  { value: 'theme', icon: LayoutGrid },
  { value: 'speaker', icon: Users },
]
/** Blocs sources affichés avant « Voir tout ». */
const PREVIEW = 3

/**
 * 10 · Syntheses — route /syntheses (UC7, administrateur).
 * Vue consolidée par réunion, thème ou intervenant, rédigée par l'IA à partir
 * des seuls blocs validés, puis relue, corrigée et validée par un humain.
 */
export default function SynthesesPage() {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const [confirmRegenerate, setConfirmRegenerate] = useState(false)
  const meetings = useSearchableMeetings()
  const knownParticipants = useKnownParticipants()

  // Sélection dans l'URL ; la cible par défaut dépend de l'axe
  const axis = (['meeting', 'theme', 'speaker'] as const).find((a) => a === params.get('by')) ?? 'theme'
  const defaults: Record<SynthesisAxis, string | undefined> = {
    meeting: meetings.data?.[0]?.id,
    theme: 'budget',
    speaker: knownParticipants.data?.[0]?.id,
  }
  const target = params.get('target') ?? defaults[axis]
  const period = (params.get('period') ?? 'all') as Period
  const selection: SynthesisSelection = { axis, target: target ?? '', period }

  const query = useSynthesis(selection, Boolean(target))
  const generate = useGenerateSynthesis()
  const save = useSaveSynthesis()
  const validate = useValidateSynthesis()
  const data = query.data

  const setParam = (key: string, value: string, defaultValue?: string) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value === defaultValue) next.delete(key)
      else next.set(key, value)
      // Changer d'axe remet la cible par défaut de ce nouvel axe
      if (key === 'by') next.delete('target')
      return next
    })

  const runGenerate = () => {
    setConfirmRegenerate(false)
    generate.mutate(
      { selection },
      {
        onSuccess: () => toast.success(t('syntheses.generated')),
        onError: () => toast.error(t('syntheses.error')),
      },
    )
  }

  const targetOptions =
    axis === 'meeting'
      ? (meetings.data ?? []).map((m) => ({ value: m.id, label: `${m.title} · ${formatShortDate(m.startsAt, i18n.language)}` }))
      : axis === 'theme'
        ? THEME_KEYS.map((k) => ({ value: k, label: t(`themes.${k}`) }))
        : (knownParticipants.data ?? []).map((p) => ({ value: p.id, label: p.name }))
  const targetLabel = targetOptions.find((o) => o.value === target)?.label ?? ''
  const noSources = data?.sources.length === 0

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={t('pages.syntheses.title')}
        description={t('syntheses.description')}
        actions={
          <Button
            onClick={() => (data?.synthesis ? setConfirmRegenerate(true) : runGenerate())}
            disabled={!data || noSources || generate.isPending}
          >
            {generate.isPending ? <Loader className="motion-safe:animate-spin" aria-hidden /> : <Sparkles aria-hidden />}
            {generate.isPending ? t('syntheses.generating') : t('syntheses.generate')}
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          name="synthesis-axis"
          legend={t('syntheses.axis.label')}
          value={axis}
          onChange={(v) => setParam('by', v, 'theme')}
          options={AXES.map((a) => ({ ...a, label: t(`syntheses.axis.${a.value}`) }))}
          className="w-full sm:w-[380px]"
        />
        <Select value={target ?? ''} onValueChange={(v) => setParam('target', v, defaults[axis])}>
          <SelectTrigger className="h-8 w-[200px] text-small" aria-label={t(`syntheses.target.${axis}`)}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {targetOptions.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={period} onValueChange={(v) => setParam('period', v, 'all')}>
          <SelectTrigger className="h-8 w-40 text-small" aria-label={t('meetings.filters.period')}>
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
      </div>

      {query.isError ? (
        <Empty title={t('syntheses.loadError')}>
          <Button variant="secondary" onClick={() => void query.refetch()}>
            {t('meetings.retry')}
          </Button>
        </Empty>
      ) : !data ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_400px]" aria-busy="true" aria-label={t('syntheses.loading')}>
          <div className="h-96 animate-pulse rounded-card bg-border/60" />
          <div className="h-96 animate-pulse rounded-card bg-border/60" />
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
          <div className="min-w-0" aria-live="polite" aria-busy={generate.isPending}>
            {generate.isPending ? (
              <Card className="flex flex-col gap-4 p-6">
                <p className="flex items-center gap-2 text-small text-ai">
                  <Sparkles className="size-4 motion-safe:animate-pulse" aria-hidden />
                  {t('syntheses.writing', { count: data.sources.length })}
                </p>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-16 animate-pulse rounded-field bg-ai-bg/60" />
                ))}
              </Card>
            ) : noSources ? (
              <Empty title={t('syntheses.noSources.title')} text={t('syntheses.noSources.text')} />
            ) : !data.synthesis ? (
              <Empty title={t('syntheses.none.title', { target: targetLabel })} text={t('syntheses.none.text', { count: data.sources.length })}>
                <Button onClick={runGenerate}>
                  <Sparkles aria-hidden />
                  {t('syntheses.generate')}
                </Button>
              </Empty>
            ) : (
              <SynthesisCard
                key={data.synthesis.generatedAt}
                title={synthesisTitle(axis, targetLabel, data, t)}
                meta={synthesisMeta(data, i18n.language, t)}
                synthesis={data.synthesis}
                saving={save.isPending}
                validating={validate.isPending}
                onSave={(sections) =>
                  save.mutate(
                    { selection, sections },
                    {
                      onSuccess: () => toast.success(t('syntheses.saved')),
                      onError: () => toast.error(t('syntheses.error')),
                    },
                  )
                }
                onValidate={() =>
                  validate.mutate(
                    { selection, validatedBy: user?.fullName ?? '—' },
                    {
                      onSuccess: () => toast.success(t('syntheses.validatedToast')),
                      onError: () => toast.error(t('syntheses.error')),
                    },
                  )
                }
              />
            )}
          </div>

          <SourcesColumn sources={data.sources} />
        </div>
      )}

      <Dialog open={confirmRegenerate} onOpenChange={setConfirmRegenerate}>
        <DialogContent closeLabel={t('common.close')}>
          <DialogHeader>
            <DialogTitle>{t('syntheses.regenerate.title')}</DialogTitle>
            <DialogDescription>{t('syntheses.regenerate.text')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setConfirmRegenerate(false)}>
              {t('syntheses.cancel')}
            </Button>
            <Button onClick={runGenerate}>
              <Sparkles aria-hidden />
              {t('syntheses.regenerate.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** « Budget — 4 réunions », « Karim Benali — 2 réunions » ou le titre de la réunion. */
function synthesisTitle(axis: SynthesisAxis, target: string, data: SynthesisData, t: TFunction) {
  if (axis === 'meeting') return data.sources[0]?.meeting.title ?? target
  return t('syntheses.title', { target, count: data.meetingCount })
}

/** « 05 nov. → 12 nov. 2026 · 11 blocs sources · 4 intervenants » */
function synthesisMeta(data: SynthesisData, lang: string, t: TFunction) {
  const dates = data.sources.map((s) => s.meeting.startsAt).sort()
  const first = dates[0]
  const last = dates[dates.length - 1]
  const range =
    first && last && first.slice(0, 10) !== last.slice(0, 10)
      ? `${formatShortDate(first, lang)} → ${formatDate(last, lang)}`
      : first
        ? formatDate(first, lang)
        : ''
  return [range, t('syntheses.sourceCount', { count: data.sources.length }), t('syntheses.speakerCount', { count: data.speakerCount })]
    .filter(Boolean)
    .join(' · ')
}

/** Colonne « Blocs sources » : les blocs validés utilisés, un clic ouvre le bloc dans sa réunion. */
function SourcesColumn({ sources }: { sources: SourceBlock[] }) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const [all, setAll] = useState(false)
  const shown = all ? sources : sources.slice(0, PREVIEW)
  const labels = {
    validated: t('live.minutes.states.validated'),
    'ai-review': t('live.minutes.states.aiReview'),
    live: t('live.minutes.states.live'),
  }

  return (
    <section aria-labelledby="synthesis-sources" className="flex min-w-0 flex-col gap-3">
      <div className="flex items-center gap-2">
        <h2 id="synthesis-sources" className="mr-auto text-h3 text-text">
          {t('syntheses.sources', { count: sources.length })}
        </h2>
        {sources.length > PREVIEW && (
          <Button variant="ghost" size="sm" onClick={() => setAll(!all)} aria-expanded={all}>
            {all ? t('syntheses.seeLess') : t('syntheses.seeAll')}
          </Button>
        )}
      </div>
      {sources.length === 0 ? (
        <p className="rounded-card border border-dashed border-border-strong px-4 py-6 text-center text-small text-text-muted">
          {t('syntheses.noSources.short')}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {shown.map(({ meeting, block, speaker }) => (
            <li key={`${meeting.id}-${block.id}`} className="flex flex-col gap-1">
              <p className="truncate text-caption text-text-muted">
                {meeting.title} · {formatShortDate(meeting.startsAt, i18n.language)}
              </p>
              <BlockCard
                time={`${formatClock(block.startSec)} – ${formatClock(block.endSec ?? block.startSec)}`}
                speaker={{ name: speaker?.label ?? '?', color: speaker?.color ?? 'slate' }}
                theme={block.theme ? { label: t(`themes.${block.theme}`), color: THEME_COLORS[block.theme] } : undefined}
                text={plainText(block.text)}
                commentCount={block.comments}
                referenceCount={block.references}
                state="validated"
                labels={labels}
                onClick={() => navigate(`/meetings/${meeting.id}/blocks/${block.id}?t=${block.startSec}`)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function Empty({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-card border border-dashed border-border-strong bg-surface px-6 py-14 text-center">
      <FileText className="size-8 text-text-placeholder" aria-hidden />
      <p className="text-h3 text-text">{title}</p>
      {text && <p className="max-w-md text-small text-text-muted">{text}</p>}
      {children && <div className="mt-2">{children}</div>}
    </div>
  )
}
