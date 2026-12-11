import type { UserSettings } from './types'

/**
 * Préférences de l'utilisateur (écran 15). Version fictive : gardées dans le navigateur,
 * une entrée par compte. Avec le backend : GET et PUT /api/users/me/settings.
 * La suppression de l'audio et la durée de conservation seront appliquées par le serveur.
 */
const storageKey = (userId: string) => `ereunion.settings.${userId}`

/** Durées de conservation proposées, en mois (RGPD : jamais illimitée). */
export const RETENTION_MONTHS = [3, 6, 12, 24] as const

/** Valeurs de départ du Figma. */
export const DEFAULT_SETTINGS: UserSettings = {
  aiDraft: true,
  askConsent: true,
  deleteAudioAfterValidation: false,
  keepRecordingsMonths: 12,
  notifications: { toReview: true, failed: true, overdueActions: true, glossary: true },
}

/** Lecture immédiate, pour les valeurs de départ des formulaires (écrans 03 et 04). */
export function readSettings(userId: string | undefined): UserSettings {
  try {
    const raw = userId && localStorage.getItem(storageKey(userId))
    if (!raw) return DEFAULT_SETTINGS
    const saved = JSON.parse(raw) as Partial<UserSettings>
    return {
      ...DEFAULT_SETTINGS,
      ...saved,
      notifications: { ...DEFAULT_SETTINGS.notifications, ...saved.notifications },
    }
  } catch {
    return DEFAULT_SETTINGS
  }
}

export async function saveSettings({ userId, settings }: { userId: string; settings: UserSettings }): Promise<UserSettings> {
  await new Promise((resolve) => setTimeout(resolve, 300))
  localStorage.setItem(storageKey(userId), JSON.stringify(settings))
  return settings
}
