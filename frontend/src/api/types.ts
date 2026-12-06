/**
 * Types de données partagés par les écrans.
 * Ils décrivent ce que renverra l'API backend ; en attendant, les données
 * fictives de api/mock/ respectent ces mêmes types.
 */
import type { PaletteColor } from '@/components/meeting/colors'

/** Rôles de l'application (epic E1) : l'admin a en plus les écrans d'administration et de pilotage. */
export type Role = 'admin' | 'redacteur'

export interface User {
  id: string
  fullName: string
  email: string
  role: Role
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
}
