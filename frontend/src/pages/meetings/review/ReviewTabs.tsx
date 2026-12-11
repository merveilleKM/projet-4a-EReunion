import { AlertTriangle, FileText, Plus, X } from 'lucide-react'
import { useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useAddMeetingParticipant, useRemoveMeetingParticipant } from '@/api/hooks/useMeetings'
import type { ReviewData } from '@/api/types'
import { solidBg } from '@/components/meeting/colors'
import { SpeakerChip } from '@/components/meeting/SpeakerChip'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/components/ui/use-toast'
import { formatClock, formatDate } from '@/lib/format'

const mmss = (sec: number) =>
  `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(Math.floor(sec % 60)).padStart(2, '0')}`

/**
 * Panneau d'analyse sous le lecteur : intervenants (avec ajout/suppression réels),
 * glossaire, références, écarts de chiffres et actions.
 */
export function ReviewTabs({
  meetingId,
  review,
  onSeekBlock,
}: {
  meetingId: string
  review: ReviewData
  onSeekBlock: (blockId: string) => void
}) {
  const { t, i18n } = useTranslation()
  const isFr = i18n.language.startsWith('fr')
  const toast = useToast()
  const addParticipant = useAddMeetingParticipant()
  const removeParticipant = useRemoveMeetingParticipant()
  const [name, setName] = useState('')
  const [role, setRole] = useState('')

  const byId = new Map(review.speakers.map((s) => [s.id, s]))
  const blockTime = (id?: string) => {
    const b = review.blocks.find((x) => x.id === id)
    return b ? formatClock(b.startSec) : '—'
  }
  const speakers = [...review.speakers].sort((a, b) => b.talkSec - a.talkSec)
  const total = speakers.reduce((sum, s) => sum + s.talkSec, 0) || 1

  const handleAddSpeaker = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    addParticipant.mutate(
      { meetingId, name: name.trim(), jobTitle: role.trim() },
      {
        onSuccess: () => {
          setName('')
          setRole('')
          toast.success(isFr ? 'Participant ajouté.' : 'Participant added.')
        },
        onError: (err) => toast.error(err instanceof Error ? err.message : t('review.saveError')),
      },
    )
  }

  return (
    <Card className="flex min-h-0 flex-col p-4">
      <Tabs defaultValue="speakers">
        <TabsList className="overflow-x-auto" aria-label={t('review.tabs.label')}>
          <TabsTrigger value="speakers">{t('review.tabs.speakers')}</TabsTrigger>
          <TabsTrigger value="glossary">{t('review.tabs.glossary', { count: review.glossary.length })}</TabsTrigger>
          <TabsTrigger value="references">{t('review.tabs.references', { count: review.references.length })}</TabsTrigger>
          <TabsTrigger value="figures">{t('review.tabs.figures', { count: review.figures.length })}</TabsTrigger>
          <TabsTrigger value="actions">{t('review.tabs.actions', { count: review.actions.length })}</TabsTrigger>
        </TabsList>

        <TabsContent value="speakers">
          <div className="flex flex-col gap-4">
            {speakers.length === 0 ? (
              <p className="py-3 text-center text-small text-text-muted">
                {isFr ? 'Aucun intervenant pour le moment.' : 'No speakers added yet.'}
              </p>
            ) : (
              <ul className="flex flex-col gap-3">
                {speakers.map((s) => {
                  const unknown = !s.participantId
                  const isRealParticipant = /^\d+$/.test(s.id)
                  return (
                    <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:flex-nowrap">
                      <div className="flex min-w-[180px] items-center gap-2">
                        <SpeakerChip name={s.label} color={s.color} unknown={unknown} />
                        {unknown && (
                          <Link to={`speakers/${s.id}`} className="text-caption text-primary hover:underline">
                            {t('live.speakersPanel.assign')}
                          </Link>
                        )}
                      </div>
                      <div className="h-2 min-w-16 flex-1 overflow-hidden rounded-full bg-background" aria-hidden>
                        <div
                          className={`h-full rounded-full ${solidBg[s.color]}`}
                          style={{ width: `${(s.talkSec / total) * 100}%` }}
                        />
                      </div>
                      <span className="font-mono text-caption font-normal text-text-muted">
                        {mmss(s.talkSec)} · {t('review.interventions', { count: s.interventions })}
                      </span>
                      {isRealParticipant && (
                        <button
                          type="button"
                          onClick={() =>
                            removeParticipant.mutate(
                              { meetingId, participantId: s.id },
                              {
                                onError: (err) =>
                                  toast.error(err instanceof Error ? err.message : t('review.saveError')),
                              },
                            )
                          }
                          aria-label={`${t('common.close')} ${s.label}`}
                          className="cursor-pointer rounded-field p-1 text-text-muted hover:bg-error-bg hover:text-error"
                        >
                          <X className="size-3.5" aria-hidden />
                        </button>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}

            <form
              onSubmit={handleAddSpeaker}
              className="grid grid-cols-1 gap-2 border-t border-border pt-3 sm:grid-cols-[1fr_1fr_auto]"
            >
              <Input
                aria-label={isFr ? 'Nom du participant' : 'Participant name'}
                placeholder={isFr ? 'Ajouter un intervenant…' : 'Add speaker name…'}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Input
                aria-label={isFr ? 'Fonction' : 'Role'}
                placeholder={isFr ? 'Fonction (optionnel)' : 'Role (optional)'}
                value={role}
                onChange={(e) => setRole(e.target.value)}
              />
              <Button type="submit" variant="secondary" size="sm" disabled={!name.trim() || addParticipant.isPending}>
                <Plus aria-hidden />
                {isFr ? 'Ajouter' : 'Add'}
              </Button>
            </form>
          </div>
        </TabsContent>

        <TabsContent value="glossary">
          <List empty={t('review.empty.glossary')}>
            {review.glossary.map((g) => (
              <li key={g.term} className="flex items-center gap-3 py-2">
                <span className="w-20 shrink-0 font-mono text-[13px] font-medium text-text">{g.term}</span>
                <span className="min-w-0 flex-1 text-small text-text-muted">{g.definition || t('review.noDefinition')}</span>
                <Badge variant={g.status === 'confirmed' ? 'success' : 'ai'}>{t(`review.glossaryStatus.${g.status}`)}</Badge>
              </li>
            ))}
          </List>
        </TabsContent>

        <TabsContent value="references">
          <List empty={t('review.empty.references')}>
            {review.references.map((r) => (
              <li key={r.id}>
                <RowButton onClick={() => onSeekBlock(r.blockId)} time={blockTime(r.blockId)}>
                  <FileText className="size-4 shrink-0 text-text-muted" aria-hidden />
                  <span className="truncate text-body font-semibold text-text">{r.document}</span>
                  <span className="truncate text-small text-text-muted">· {r.location}</span>
                </RowButton>
              </li>
            ))}
          </List>
        </TabsContent>

        <TabsContent value="figures">
          <List empty={t('review.empty.figures')}>
            {review.figures.map((f) => (
              <li key={f.id}>
                <RowButton onClick={() => onSeekBlock(f.blockId)} time={blockTime(f.blockId)}>
                  <AlertTriangle className="size-4 shrink-0 text-warning" aria-hidden />
                  <span className="min-w-0 text-small text-text">
                    {t('review.figureRow', { said: f.said, file: f.file, reference: f.reference })}
                  </span>
                  <Badge variant="warning" className="ml-auto">
                    {f.gap}
                  </Badge>
                </RowButton>
              </li>
            ))}
          </List>
        </TabsContent>

        <TabsContent value="actions">
          <List empty={t('review.empty.actions')}>
            {review.actions.map((a) => {
              const owner = byId.get(a.ownerId)
              return (
                <li key={a.id}>
                  <RowButton onClick={() => a.blockId && onSeekBlock(a.blockId)} time={blockTime(a.blockId)}>
                    <span className={`min-w-0 flex-1 text-body ${a.status === 'done' ? 'text-text-muted line-through' : 'text-text'}`}>
                      {a.text}
                    </span>
                    {owner && <SpeakerChip name={owner.label} color={owner.color} className="hidden sm:inline-flex" />}
                    {a.due && (
                      <span className="shrink-0 text-small text-text-muted">{formatDate(a.due, i18n.language)}</span>
                    )}
                  </RowButton>
                </li>
              )
            })}
          </List>
        </TabsContent>
      </Tabs>
    </Card>
  )
}

function List({ empty, children }: { empty: string; children: ReactNode[] }) {
  if (children.length === 0) return <p className="py-6 text-center text-small text-text-muted">{empty}</p>
  return <ul className="flex flex-col divide-y divide-border">{children}</ul>
}

/** Ligne cliquable : se place sur le bloc concerné dans le lecteur. */
function RowButton({ time, onClick, children }: { time: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full cursor-pointer items-center gap-2.5 rounded-field px-1 py-2 text-left hover:bg-background"
    >
      <span className="w-16 shrink-0 font-mono text-caption font-normal text-text-placeholder">{time}</span>
      {children}
    </button>
  )
}
