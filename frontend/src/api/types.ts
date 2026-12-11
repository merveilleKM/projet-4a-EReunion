/**
 * Types de données partagés par les écrans.
 * Ils décrivent ce que renverra l'API backend ; en attendant, les données
 * fictives de api/mock/ respectent ces mêmes types.
 */
import type { PaletteColor } from '@/components/meeting/colors'

/** Rôles de l'application (epic E1) : l'admin a en plus les écrans d'administration et de pilotage. */
export type Role = 'admin' | 'redacteur'

/** active : peut se connecter · invited : invitation envoyée, pas encore acceptée · deactivated : accès coupé. */
export type UserStatus = 'active' | 'invited' | 'deactivated'

export interface User {
  id: string
  fullName: string
  email: string
  role: Role
  status: UserStatus
  /** Dernière activité (ISO 8601) ; null si la personne ne s'est jamais connectée. */
  lastActiveAt: string | null
  /** Couleur de l'avatar : la même que comme intervenant. */
  color: PaletteColor
  /** Photo de profil (image réduite, data URL). */
  photo?: string
}

/** Sujets de la cloche, que chacun peut couper dans ses paramètres (écran 15). */
export type NotificationKind = 'toReview' | 'failed' | 'overdueActions' | 'glossary'

export interface AppNotification {
  id: string
  kind: NotificationKind
  /** Titre de la réunion, texte de l'action ou abréviations concernées. */
  subject: string
  /** Blocs à relire, jours de retard ou termes à confirmer, selon le type. */
  count?: number
  href: string
}

/** Préférences d'un utilisateur (écran 15). */
export interface UserSettings {
  /** Valeur de départ de « L'IA rédige pendant l'enregistrement » pour une nouvelle réunion. */
  aiDraft: boolean
  /** Case de consentement obligatoire avant d'enregistrer (écran 04). */
  askConsent: boolean
  deleteAudioAfterValidation: boolean
  keepRecordingsMonths: number
  notifications: Record<NotificationKind, boolean>
}

/** Personne qui participe à une réunion, avec sa couleur d'intervenant. */
export interface Participant {
  id: string
  name: string
  color: PaletteColor
  /** Fonction dans l'entreprise (affichée dans la liste des participants attendus). */
  jobTitle?: string
}

/** Document de référence joint à la réunion (nom + taille en octets). */
export interface MeetingDocument {
  name: string
  size: number
}

/** Origine de la vidéo : capture en direct ou fichier importé (UC1). */
export type MeetingSource = 'live' | 'import'

/**
 * Cycle de vie d'une réunion :
 * scheduled -> recording -> finalizing (traitement IA, UC10) -> to_review -> validated
 * failed = le traitement a échoué.
 */
export type MeetingStatus = 'scheduled' | 'recording' | 'finalizing' | 'to_review' | 'validated' | 'failed'

export interface Meeting {
  id: string
  title: string
  /** Nombre de points à l'ordre du jour. */
  agendaCount: number
  /** Date et heure de début (ISO 8601). */
  startsAt: string
  /** Durée en secondes ; null si la réunion n'a pas encore eu lieu. */
  durationSec: number | null
  participants: Participant[]
  source: MeetingSource
  status: MeetingStatus
  /** Blocs proposés par l'IA restant à relire (statut to_review). */
  blocksToReview?: number
  /** Avancement du traitement en % (statut finalizing). */
  progress?: number
  /** Pendant l'enregistrement : blocs déjà rédigés et auteur du lancement. */
  blocksDrafted?: number
  startedBy?: string
  /** Points de l'ordre du jour, documents de référence et réglages de capture (écran 03). */
  agenda?: string[]
  documents?: MeetingDocument[]
  capture?: CaptureSettings
  /** Présence d'un fichier vidéo stocké côté backend. */
  hasVideo?: boolean
  videoFilename?: string | null
}

/** Source audio pour la capture en direct (écran 03, étape Capture). */
export type AudioSource = 'room' | 'app' | 'both'

export interface CaptureSettings {
  audioSource: AudioSource
  /** Langue parlée pendant la réunion et langue du compte rendu (codes ISO : fr, en…). */
  spokenLanguage: string
  minutesLanguage: string
  /** L'IA rédige des blocs pendant l'enregistrement (à valider ensuite). */
  aiDraft: boolean
  /** Options IA réglées sur l'écran 04 « Prêt à enregistrer ». */
  checkFigures?: boolean
  detectAbbreviations?: boolean
  liveSubtitles?: boolean
}

/** Données saisies dans la modale « Nouvelle réunion ». */
export interface NewMeetingInput {
  title: string
  startsAt: string
  agenda: string[]
  participants: Participant[]
  documents: MeetingDocument[]
  source: MeetingSource
  capture: CaptureSettings
  /** true = « Enregistrer comme planifiée » (pas de capture tout de suite). */
  scheduleOnly: boolean
  /** Fichier vidéo réel à téléverser côté backend (mode import). */
  importFile?: File | null
}

/* ---------- Réunion en direct (écran 05) et compte rendu ---------- */

/** Thèmes détectés par l'IA (couleurs : components/meeting/themes.ts). */
export type ThemeKey = 'budget' | 'marketing' | 'logistics' | 'planning' | 'staffing' | 'risks'

/**
 * Voix détectée dans l'enregistrement. Sans participantId, la voix n'est pas encore
 * identifiée (« SPEAKER_04 ») : on peut l'attribuer à un participant (UC3).
 */
export interface Speaker {
  id: string
  label: string
  color: PaletteColor
  participantId?: string
  /** Temps de parole cumulé, en secondes. */
  talkSec: number
}

/** Phrase de la transcription ; atSec = secondes depuis le début de l'enregistrement. */
export interface TranscriptEntry {
  id: string
  atSec: number
  speakerId: string
  text: string
}

/** live = en cours de rédaction · to_review = proposé par l'IA · validated = relu par un humain. */
export type BlockStatus = 'live' | 'to_review' | 'validated'

/** Bloc du compte rendu (UC2). */
export interface MinuteBlock {
  id: string
  startSec: number
  /** null tant que le bloc est en cours de rédaction. */
  endSec: number | null
  speakerId: string
  theme?: ThemeKey
  /** Résumé en une ligne (écran 08). */
  summary?: string
  text: string
  comments: number
  references: number
  status: BlockStatus
  /** Marqué comme décision pendant la réunion (bouton « Marquer une décision »). */
  decision?: boolean
  /** Note ajoutée à la main par le rédacteur. */
  note?: boolean
}

/** Alertes de l'IA pendant l'enregistrement. */
export type LiveAlert =
  | { id: string; kind: 'figure'; said: string; file: string; reference: string; gap: string }
  | { id: string; kind: 'abbreviation'; term: string }

/** État de la capture en direct renvoyé par l'API. */
export interface LiveSession {
  speakers: Speaker[]
  lines: TranscriptEntry[]
  blocks: MinuteBlock[]
  alerts: LiveAlert[]
  /** Position dans le scénario de démonstration (simulation du flux en direct). */
  scriptCursor: number
}

/* ---------- Relecture de la réunion (écran 07) ---------- */

/** Abréviation du glossaire partagé (écran 14) ; « à confirmer » si l'IA l'a détectée. */
export interface GlossaryTerm {
  term: string
  definition: string
  status: 'confirmed' | 'to_confirm'
}

/** Ligne de l'écran 14 : le terme, où il est utilisé et une phrase d'exemple. */
export interface GlossaryRow extends GlossaryTerm {
  id: string
  uses: number
  meetings: Pick<Meeting, 'id' | 'title'>[]
  example?: string
}

/** Lien entre un bloc et un document de référence (UC4). */
export interface BlockReference {
  id: string
  blockId: string
  document: string
  location: string
}

/** Chiffre prononcé qui ne correspond pas au document de référence. */
export interface FigureGap {
  id: string
  blockId: string
  said: string
  file: string
  reference: string
  gap: string
}

/** Commentaire laissé sur un bloc pendant la relecture (écran 08). */
export interface BlockComment {
  id: string
  blockId: string
  author: string
  /** Date ISO. */
  at: string
  text: string
}

/** État d'une action ; « en retard » se déduit de l'échéance. */
export type ActionStatus = 'todo' | 'in_progress' | 'done'

/**
 * Action à suivre (UC6) ; ownerId = id d'un intervenant de la réunion.
 * blockId : moment de la réunion d'où vient l'action (absent si créée à la main sans moment).
 */
export interface ActionItem {
  id: string
  blockId?: string
  text: string
  ownerId: string
  /** Date AAAA-MM-JJ */
  due?: string
  /** « À faire » si absent. */
  status?: ActionStatus
}

/** Tout ce dont l'écran de relecture a besoin. */
export interface ReviewData {
  durationSec: number
  hasVideo?: boolean
  videoFilename?: string | null
  speakers: (Speaker & { interventions: number })[]
  lines: TranscriptEntry[]
  blocks: MinuteBlock[]
  glossary: GlossaryTerm[]
  references: BlockReference[]
  comments: BlockComment[]
  figures: FigureGap[]
  actions: ActionItem[]
}

/* ---------- Synthèses (écran 10) ---------- */

/** Axe de la synthèse : une réunion, un thème ou un intervenant. */
export type SynthesisAxis = 'meeting' | 'theme' | 'speaker'

/** Moment d'une réunion d'où vient un point de la synthèse (lien « ▶ 12 nov. · 00:39:58 »). */
export interface SynthesisSource {
  meetingId: string
  meetingTitle: string
  startsAt: string
  blockId: string
  startSec: number
}

export interface SynthesisItem {
  id: string
  text: string
  sources: SynthesisSource[]
}

/** Synthèse rédigée par l'IA à partir des seuls blocs validés, puis relue et validée (UC7). */
export interface Synthesis {
  /** Sélection d'origine, ex. « theme:budget:all ». */
  key: string
  keyPoints: SynthesisItem[]
  decisions: SynthesisItem[]
  questions: SynthesisItem[]
  status: 'draft' | 'validated'
  generatedAt: string
  /** Modifiée à la main depuis la génération. */
  edited?: boolean
  validatedBy?: string
  validatedAt?: string
}
