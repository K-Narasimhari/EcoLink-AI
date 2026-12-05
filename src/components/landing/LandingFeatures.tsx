import React from 'react'
import { useTranslation } from 'react-i18next'
import { CheckCircle2, Compass, MapPin, Sparkles } from 'lucide-react'

const FEATURE_ICONS = [Sparkles, MapPin, Compass, CheckCircle2]

export const LandingFeatures: React.FC = () => {
  const { t } = useTranslation()
  const items = t('landing.features.items', { returnObjects: true }) as {
    title: string
    description: string
  }[]

  return (
    <section id="features" className="py-16 sm:py-20 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-[#176B3A]">
            {t('landing.features.eyebrow')}
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
            {t('landing.features.heading')}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((feat, idx) => {
            const Icon = FEATURE_ICONS[idx] || Sparkles
            return (
              <div
                key={feat.title}
                className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs hover:border-[#176B3A]/50 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="w-10 h-10 rounded-lg bg-[#EBF5EE] text-[#176B3A] border border-[#CBE5D4] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mb-2">
                    {feat.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
