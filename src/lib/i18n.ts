import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import frResources from '@/locales/fr.json'
import enResources from '@/locales/en.json'

/**
 * i18n setup. Language priority order :
 * 1. localStorage value if user picked manually
 * 2. trip_config.language (set in App.tsx via i18n.changeLanguage when config loads)
 * 3. browser navigator.language detection
 * 4. fallback 'fr'
 */
i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'fr',
    supportedLngs: ['fr', 'en'],
    interpolation: { escapeValue: false },
    resources: {
      fr: { translation: frResources },
      en: { translation: enResources },
    },
    detection: {
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'i18nextLng',
      caches: ['localStorage'],
    },
  })

export default i18n
