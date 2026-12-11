import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from './locales/en.json'
import fr from './locales/fr.json'

/**
 * Traductions de l'interface. L'anglais est la langue par défaut (exigence cahier des charges) ;
 * le choix de l'utilisateur est mémorisé dans le navigateur (localStorage).
 */
export const LANGUAGES = ['en', 'fr'] as const
export type Language = (typeof LANGUAGES)[number]

const STORAGE_KEY = 'ereunion.lang'
const saved = localStorage.getItem(STORAGE_KEY)

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, fr: { translation: fr } },
  lng: saved === 'fr' ? 'fr' : 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false }, // React échappe déjà le HTML
})

// Mémorise la langue et met à jour <html lang> (lecteurs d'écran, correcteurs)
i18n.on('languageChanged', (lng) => {
  localStorage.setItem(STORAGE_KEY, lng)
  document.documentElement.lang = lng
})
document.documentElement.lang = i18n.language

export default i18n
