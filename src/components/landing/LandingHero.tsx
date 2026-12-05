import React from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowRight, CheckCircle2, MapPin, Sparkles, ShieldCheck } from 'lucide-react'

export const LandingHero: React.FC = () => {
  const { t } = useTranslation()

  return (
    <section id="home" className="bg-white py-16 sm:py-24 border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EBF5EE] text-[#176B3A] text-xs font-semibold border border-[#CBE5D4]">
            <span className="w-2 h-2 rounded-full bg-[#176B3A]" />
            {t('landing.hero.badge')}
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.12]">
            {t('landing.hero.headlineStart')}{' '}
            <span className="text-[#176B3A]">{t('landing.hero.headlineHighlight')}</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
            {t('landing.hero.description')}
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              to="/report"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#176B3A] hover:bg-[#12542D] text-white font-semibold text-sm shadow-xs transition-colors"
            >
              <span>{t('landing.hero.ctaStart')}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <a
              href="#features"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-white hover:bg-[#F4FAF6] text-slate-800 border border-slate-300 font-semibold text-sm transition-colors"
            >
              <span>{t('landing.hero.ctaFeatures')}</span>
            </a>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-slate-200 bg-[#F4FAF6] p-5 sm:p-6 shadow-sm">
            <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4 shadow-2xs">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#176B3A]" />
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    {t('landing.hero.previewTitle')}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[#176B3A] bg-[#EBF5EE] px-2 py-0.5 rounded font-semibold">
                  {t('landing.hero.previewBadge')}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3.5 rounded-lg border border-slate-200 bg-white space-y-1.5">
                  <div className="flex items-center gap-2 text-[#176B3A] font-semibold text-xs">
                    <Sparkles className="w-4 h-4" />
                    <span>{t('landing.hero.card1Title')}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {t('landing.hero.card1Desc')}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200 bg-white space-y-1.5">
                  <div className="flex items-center gap-2 text-[#176B3A] font-semibold text-xs">
                    <MapPin className="w-4 h-4" />
                    <span>{t('landing.hero.card2Title')}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {t('landing.hero.card2Desc')}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200 bg-white space-y-1.5">
                  <div className="flex items-center gap-2 text-[#176B3A] font-semibold text-xs">
                    <ShieldCheck className="w-4 h-4" />
                    <span>{t('landing.hero.card3Title')}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {t('landing.hero.card3Desc')}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg border border-slate-200 bg-white space-y-1.5">
                  <div className="flex items-center gap-2 text-[#176B3A] font-semibold text-xs">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t('landing.hero.card4Title')}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    {t('landing.hero.card4Desc')}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
