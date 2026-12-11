import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useReducer, useRef } from 'react'
import { saveLiveSession } from '@/api/live'
import { demoScript } from '@/api/mock/live'
import type { LiveSession, MinuteBlock, Participant } from '@/api/types'

/**
 * Simulation du flux en direct (écran 05) : toutes les FEED_EVERY_MS, la phrase
 * suivante du scénario arrive, et l'IA ouvre un nouveau bloc quand le sujet change.
 * Avec le backend, ces événements viendront d'un WebSocket au lieu d'un minuteur.
 */
const FEED_EVERY_MS = 7000

export interface FeedState extends LiveSession {
  /** Temps brut (secondes depuis le lancement) au moment de la pause ; null = enregistrement actif. */
  pausedAt: number | null
  /** Total des pauses, retiré du chronomètre. */
  pausedTotal: number
}

type Action =
  | { type: 'feed'; at: number; aiDraft: boolean }
  | { type: 'pause'; elapsed: number }
  | { type: 'resume'; elapsed: number }
  | { type: 'toggleDecision'; blockId: string }
  | { type: 'addBlock'; block: MinuteBlock; speaker?: LiveSession['speakers'][number] }
  | { type: 'assign'; speakerId: string; participant: Participant }

function reducer(state: FeedState, action: Action): FeedState {
  switch (action.type) {
    case 'feed': {
      const item = demoScript[state.scriptCursor]
      if (!item) return state // fin du scénario de démonstration
      const speakerId = `spk-${item.speaker}`
      const previous = state.lines.at(-1)
      // Temps de parole : l'intervenant précédent a parlé jusqu'à cette phrase
      const spoken = previous ? Math.min(60, Math.max(1, action.at - previous.atSec)) : 0
      const speakers = state.speakers.map((s) =>
        previous && s.id === previous.speakerId ? { ...s, talkSec: s.talkSec + spoken } : s,
      )

      let blocks = state.blocks
      if (item.block && action.aiDraft) {
        // Le bloc en cours est terminé : il passe « À relire » ; un nouveau bloc démarre
        blocks = blocks.map((b) => (b.status === 'live' ? { ...b, status: 'to_review', endSec: action.at - 1 } : b))
        blocks = [
          ...blocks,
          {
            id: `b-live-${state.scriptCursor}`,
            startSec: action.at,
            endSec: null,
            speakerId: `spk-${item.block.speaker ?? item.speaker}`,
            theme: item.block.theme,
            text: item.block.text,
            comments: 0,
            references: 0,
            status: 'live',
          },
        ]
      }

      return {
        ...state,
        speakers,
        blocks,
        lines: [...state.lines, { id: `l-${state.scriptCursor}`, atSec: action.at, speakerId, text: item.text }],
        alerts: item.alert && !state.alerts.some((a) => a.id === item.alert!.id) ? [...state.alerts, item.alert] : state.alerts,
        scriptCursor: state.scriptCursor + 1,
      }
    }
    case 'pause':
      return state.pausedAt === null ? { ...state, pausedAt: action.elapsed } : state
    case 'resume':
      return state.pausedAt === null
        ? state
        : { ...state, pausedAt: null, pausedTotal: state.pausedTotal + (action.elapsed - state.pausedAt) }
    case 'toggleDecision':
      return {
        ...state,
        blocks: state.blocks.map((b) => (b.id === action.blockId ? { ...b, decision: !b.decision } : b)),
      }
    case 'addBlock':
      return {
        ...state,
        speakers:
          action.speaker && !state.speakers.some((s) => s.id === action.speaker!.id)
            ? [...state.speakers, action.speaker]
            : state.speakers,
        blocks: [...state.blocks, action.block],
      }
    case 'assign':
      return {
        ...state,
        speakers: state.speakers.map((s) =>
          s.id === action.speakerId
            ? { ...s, label: action.participant.name, color: action.participant.color, participantId: action.participant.id }
            : s,
        ),
      }
  }
}

export function useLiveFeed({
  meetingId,
  initial,
  elapsed,
  aiDraft,
}: {
  meetingId: string
  initial: LiveSession
  /** Secondes écoulées depuis le lancement (pauses comprises). */
  elapsed: number
  aiDraft: boolean
}) {
  const queryClient = useQueryClient()
  const [state, dispatch] = useReducer(reducer, initial, (s) => ({ ...s, pausedAt: null, pausedTotal: 0 }))

  /** Chronomètre affiché = temps écoulé moins les pauses. */
  const clock = (state.pausedAt ?? elapsed) - state.pausedTotal

  // Refs : le minuteur lit toujours les dernières valeurs sans être recréé
  const clockRef = useRef(clock)
  const stateRef = useRef(state)
  useEffect(() => {
    clockRef.current = clock
    stateRef.current = state
  })

  const paused = state.pausedAt !== null
  useEffect(() => {
    if (paused) return
    const timer = window.setInterval(
      () => dispatch({ type: 'feed', at: Math.floor(clockRef.current), aiDraft }),
      FEED_EVERY_MS,
    )
    return () => window.clearInterval(timer)
  }, [paused, aiDraft])

  // En quittant l'écran, la session est gardée : on la retrouve en revenant
  useEffect(
    () => () => {
      const { pausedAt: _p, pausedTotal: _t, ...session } = stateRef.current
      queryClient.setQueryData(['meetings', meetingId, 'live'], session)
      void saveLiveSession({ meetingId, session })
    },
    [meetingId, queryClient],
  )

  return { state, dispatch, clock, paused }
}
