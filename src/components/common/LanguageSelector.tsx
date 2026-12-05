import React from 'react'
import { Globe } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { SUPPORTED_LANGUAGES, SupportedLanguage } from '../../i18n'

interface LanguageSelectorProps {
  className?: string
  compact?: boolean
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  className = '',
  compact = false,
}) => {
  const { i18n, t } = useTranslation()
  const currentLng = (i18n.resolvedLanguage || i18n.language || 'en') as SupportedLanguage

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    i18n.changeLanguage(e.target.value)
  }

  return (
    <div
      className={`inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs ${className}`}
    >
      <Globe className="w-3.5 h-3.5 text-[#176B3A] shrink-0" aria-hidden="true" />
      {!compact && (
        <span className="text-slate-500 font-medium hidden sm:inline">
          {t('common.language')}:
        </span>
      )}
      <select
        value={currentLng}
        onChange={handleChange}
        aria-label={t('common.language')}
        className="bg-transparent text-slate-800 font-semibold text-xs focus:outline-none cursor-pointer pr-1"
      >
        {SUPPORTED_LANGUAGES.map((lng) => (
          <option key={lng.code} value={lng.code}>
            {lng.nativeLabel}
          </option>
        ))}
      </select>
    </div>
  )
}
