import React from 'react'
import { useTranslation } from 'react-i18next'
import { AlertTriangle, Check, Compass, MapPin, Sparkles } from 'lucide-react'

const SOLUTION_ICONS = [Sparkles, MapPin, Compass]

export const LandingAbout: React.FC = () => {
  const { t } = useTranslation()
  const challenges = t('landing.about.challenges', { returnObjects: true }) as string[]
  const solutions = t('landing.about.solutions', { returnObjects: true }) as {
    title: string
    text: string
  }[]

  return (
    <section id="about" className="py-16 sm:py-20 bg-[#F4FAF6] border-b border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-[#176B3A]">
            {t('landing.about.eyebrow')}
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
            {t('landing.about.heading')}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
            {t('landing.about.intro')}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2.5 text-slate-900 font-bold text-base">
              <span className="p-2 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
                <AlertTriangle className="w-4 h-4" />
              </span>
              <span>{t('landing.about.challengesTitle')}</span>
            </div>

            <ul className="space-y-3">
              {challenges.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-slate-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-600 mt-2 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-6 shadow-2xs space-y-4">
            <div className="flex items-center gap-2.5 text-slate-900 font-bold text-base">
              <span className="p-2 rounded-lg bg-[#EBF5EE] text-[#176B3A] border border-[#CBE5D4]">
                <Check className="w-4 h-4" />
              </span>
              <span>{t('landing.about.solutionsTitle')}</span>
            </div>

            <div className="space-y-4">
              {solutions.map((sol, idx) => {
                const Icon = SOLUTION_ICONS[idx] || Sparkles
                return (
                  <div key={sol.title} className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-[#F4FAF6] text-[#176B3A] border border-[#CBE5D4] shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{sol.title}</h3>
                      <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                        {sol.text}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
