import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import fr from './locales/fr.json'

/**
 * Traductions de l'interface. Le français est la langue par défaut ;
 * le choix de l'utilisateur est mémorisé dans le navigateur (localStorage).
 * Dans un composant : const { t } = useTranslation();  t('nav.meetings')
 */
export const LANGUAGES = ['fr', 'en'] as const
export type Language = (typeof LANGUAGES)[number]

const STORAGE_KEY = 'ereunion.lang'
const saved = localStorage.getItem(STORAGE_KEY)

void i18n.use(initReactI18next).init({
  resources: { fr: { translation: fr }, en: { translation: en } },
  lng: saved === 'en' ? 'en' : 'fr',
  fallbackLng: 'fr',
  interpolation: { escapeValue: false }, // React échappe déjà le HTML
})

// Mémorise la langue et met à jour <html lang> (lecteurs d'écran, correcteurs)
i18n.on('languageChanged', (lng) => {
  localStorage.setItem(STORAGE_KEY, lng)
  document.documentElement.lang = lng
})
document.documentElement.lang = i18n.language

export default i18n
