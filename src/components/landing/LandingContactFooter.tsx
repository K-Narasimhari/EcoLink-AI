import React from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, Leaf } from 'lucide-react'

const CURRENT_YEAR = new Date().getFullYear()

export const LandingContact: React.FC = () => {
  const { t } = useTranslation()

  return (
    <section id="contact" className="py-16 sm:py-20 bg-[#F4FAF6] border-b border-slate-200/70">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-5">
        <span className="text-xs font-bold uppercase tracking-wider text-[#176B3A]">
          {t('landing.contact.eyebrow')}
        </span>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {t('landing.contact.heading')}
        </h2>
        <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
          {t('landing.contact.description')}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
          <Link
            to="/report"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#176B3A] hover:bg-[#12542D] text-white font-semibold text-sm shadow-2xs transition-colors"
          >
            <span>{t('landing.contact.ctaReport')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-sm transition-colors"
          >
            <span>{t('landing.contact.ctaDashboard')}</span>
          </Link>
        </div>
      </div>
    </section>
  )
}

export const LandingFooter: React.FC = () => {
  const { t } = useTranslation()

  return (
    <footer className="bg-white border-t border-slate-200 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-slate-100">
          <div className="md:col-span-5 space-y-3">
            <a href="#home" className="inline-flex items-center gap-2.5 text-slate-900 font-bold">
              <span className="w-8 h-8 rounded-lg bg-[#176B3A] text-white flex items-center justify-center">
                <Leaf className="w-4 h-4" />
              </span>
              <span className="text-base font-extrabold">
                EcoLink <span className="text-[#176B3A]">AI</span>
              </span>
            </a>
            <p className="text-xs sm:text-sm text-slate-600 max-w-sm leading-relaxed">
              {t('landing.footer.description')}
            </p>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {t('landing.footer.navigation')}
            </h4>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
              <li>
                <a href="#home" className="hover:text-[#176B3A] transition-colors">
                  {t('landing.nav.home')}
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-[#176B3A] transition-colors">
                  {t('landing.nav.about')}
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-[#176B3A] transition-colors">
                  {t('landing.nav.features')}
                </a>
              </li>
              <li>
                <a href="#impact" className="hover:text-[#176B3A] transition-colors">
                  {t('landing.nav.impact')}
                </a>
              </li>
              <li>
                <a href="#contact" className="hover:text-[#176B3A] transition-colors">
                  {t('landing.nav.contact')}
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {t('landing.footer.sdgAlignment')}
            </h4>
            <div className="flex items-center gap-2">
              {[
                { num: 6, bg: 'bg-[#0A97D9]' },
                { num: 11, bg: 'bg-[#F99D26]' },
                { num: 12, bg: 'bg-[#CF8D2A]' },
                { num: 13, bg: 'bg-[#3F7E44]' },
              ].map((sdg) => (
                <a
                  key={sdg.num}
                  href="#impact"
                  aria-label={`SDG ${sdg.num}`}
                  className={`w-7 h-7 rounded-md ${sdg.bg} text-white font-bold text-xs flex items-center justify-center`}
                >
                  {sdg.num}
                </a>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            &copy; {CURRENT_YEAR} {t('landing.footer.rights')}
          </span>
          <span>{t('landing.footer.subtitle')}</span>
        </div>
      </div>
    </footer>
  )
}
