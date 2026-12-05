import React from 'react'
import { useTranslation } from 'react-i18next'
import { Camera, CheckCircle2, Compass, MapPin } from 'lucide-react'

const STEP_ICONS = [Camera, MapPin, Compass, CheckCircle2]

export const LandingHowItWorks: React.FC = () => {
  const { t } = useTranslation()
  const steps = t('landing.howItWorks.steps', { returnObjects: true }) as {
    title: string
    description: string
  }[]

  return (
    <section className="py-16 sm:py-20 bg-[#F4FAF6] border-b border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-[#176B3A]">
            {t('landing.howItWorks.eyebrow')}
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
            {t('landing.howItWorks.heading')}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {steps.map((item, idx) => {
            const Icon = STEP_ICONS[idx] || Camera
            const num = String(idx + 1).padStart(2, '0')
            return (
              <div
                key={item.title}
                className="bg-white rounded-xl border border-slate-200 p-6 shadow-2xs relative flex flex-col"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="w-10 h-10 rounded-lg bg-[#176B3A] text-white flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-xs font-mono font-bold text-[#176B3A] bg-[#EBF5EE] px-2.5 py-1 rounded-full border border-[#CBE5D4]">
                    {t('landing.howItWorks.stepPrefix')} {num}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
