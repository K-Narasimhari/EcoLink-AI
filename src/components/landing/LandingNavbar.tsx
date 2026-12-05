import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { Leaf, Menu, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { LanguageSelector } from '../common/LanguageSelector'

const SDG_TILES = [
  { number: 6, bg: 'bg-[#0A97D9]', label: 'SDG 6' },
  { number: 11, bg: 'bg-[#F99D26]', label: 'SDG 11' },
  { number: 12, bg: 'bg-[#CF8D2A]', label: 'SDG 12' },
  { number: 13, bg: 'bg-[#3F7E44]', label: 'SDG 13' },
]

export const LandingNavbar: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { isAuthenticated } = useAuth()
  const { t } = useTranslation()

  const navLinks = [
    { label: t('landing.nav.home'), href: '#home' },
    { label: t('landing.nav.about'), href: '#about' },
    { label: t('landing.nav.features'), href: '#features' },
    { label: t('landing.nav.impact'), href: '#impact' },
    { label: t('landing.nav.contact'), href: '#contact' },
  ]

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <a
          href="#home"
          className="flex items-center gap-2.5 text-slate-900 font-bold tracking-tight shrink-0"
        >
          <span className="w-9 h-9 rounded-lg bg-[#176B3A] text-white flex items-center justify-center shadow-2xs">
            <Leaf className="w-5 h-5" />
          </span>
          <span className="text-lg font-extrabold text-slate-900">
            EcoLink <span className="text-[#176B3A]">AI</span>
          </span>
        </a>

        <nav className="hidden md:flex items-center gap-7" aria-label="Primary Navigation">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-slate-600 hover:text-[#176B3A] transition-colors"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <LanguageSelector compact />

          <div className="hidden sm:flex items-center gap-2.5">
            <Link
              to={isAuthenticated ? '/dashboard' : '/login'}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 hover:text-[#176B3A] hover:bg-[#F4FAF6] transition-colors"
            >
              {isAuthenticated ? t('landing.nav.dashboard') : t('landing.nav.login')}
            </Link>
            <Link
              to={isAuthenticated ? '/report' : '/register'}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#176B3A] hover:bg-[#12542D] text-white shadow-2xs transition-colors"
            >
              {t('landing.nav.getStarted')}
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Compact Top SDG Number Tiles */}
      <div className="border-t border-slate-100 bg-[#F4FAF6]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-end gap-2">
          <span className="text-xs font-semibold text-slate-600 mr-1">
            {t('landing.nav.sdgs')}
          </span>
          {SDG_TILES.map((sdg) => (
            <a
              key={sdg.number}
              href="#impact"
              aria-label={sdg.label}
              className={`w-7 h-7 rounded-md ${sdg.bg} text-white font-bold text-xs flex items-center justify-center shadow-2xs hover:opacity-90 transition-opacity`}
            >
              {sdg.number}
            </a>
          ))}
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <nav className="flex flex-col space-y-2" aria-label="Mobile Navigation">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-[#F4FAF6] hover:text-[#176B3A]"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="pt-2 border-t border-slate-100 flex flex-col sm:hidden gap-2">
            <Link
              to={isAuthenticated ? '/dashboard' : '/login'}
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center px-4 py-2.5 rounded-lg text-sm font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              {isAuthenticated ? t('landing.nav.dashboard') : t('landing.nav.login')}
            </Link>
            <Link
              to={isAuthenticated ? '/report' : '/register'}
              onClick={() => setMobileMenuOpen(false)}
              className="w-full text-center px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#176B3A] text-white hover:bg-[#12542D]"
            >
              {t('landing.nav.getStarted')}
            </Link>
          </div>
        </div>
      )}
    </header>
  )
}
