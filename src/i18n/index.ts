import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

import en from './locales/en.json'
import te from './locales/te.json'
import hi from './locales/hi.json'

export const LANGUAGE_STORAGE_KEY = 'ecolink_language'
export type SupportedLanguage = 'en' | 'te' | 'hi'

export const SUPPORTED_LANGUAGES: { code: SupportedLanguage; nativeLabel: string }[] = [
  { code: 'en', nativeLabel: 'English' },
  { code: 'te', nativeLabel: 'తెలుగు' },
  { code: 'hi', nativeLabel: 'हिन्दी' },
]

function getInitialLanguage(): SupportedLanguage {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (saved === 'en' || saved === 'te' || saved === 'hi') {
      return saved
    }
  } catch {
    // Ignore storage access errors
  }
  return 'en'
}

const initialLng = getInitialLanguage()
if (typeof document !== 'undefined') {
  document.documentElement.lang = initialLng
}

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    te: { translation: te },
    hi: { translation: hi },
  },
  lng: initialLng,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
})

i18n.on('languageChanged', (lng) => {
  try {
    if (lng === 'en' || lng === 'te' || lng === 'hi') {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lng)
    }
  } catch {
    // Ignore storage access errors
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lng
  }
})

export default i18n
