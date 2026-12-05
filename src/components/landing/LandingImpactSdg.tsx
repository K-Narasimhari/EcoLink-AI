import React from 'react'
import { useTranslation } from 'react-i18next'

const SDG_STYLES: Record<number, { accentBorder: string; badgeBg: string }> = {
  6: { accentBorder: 'border-t-4 border-t-[#0A97D9]', badgeBg: 'bg-[#0A97D9]' },
  11: { accentBorder: 'border-t-4 border-t-[#F99D26]', badgeBg: 'bg-[#F99D26]' },
  12: { accentBorder: 'border-t-4 border-t-[#CF8D2A]', badgeBg: 'bg-[#CF8D2A]' },
  13: { accentBorder: 'border-t-4 border-t-[#3F7E44]', badgeBg: 'bg-[#3F7E44]' },
}

export const LandingImpactSdg: React.FC = () => {
  const { t } = useTranslation()
  const cards = t('landing.impact.cards', { returnObjects: true }) as {
    number: number
    title: string
    points: string[]
  }[]

  return (
    <section id="impact" className="py-16 sm:py-20 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <span className="text-xs font-bold uppercase tracking-wider text-[#176B3A]">
            {t('landing.impact.eyebrow')}
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2 tracking-tight">
            {t('landing.impact.heading')}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
            {t('landing.impact.subtitle')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {cards.map((card) => {
            const style = SDG_STYLES[card.number] || SDG_STYLES[13]
            return (
              <div
                key={card.number}
                className={`bg-white rounded-xl border border-slate-200 ${style.accentBorder} p-6 shadow-2xs space-y-4`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-10 h-10 rounded-lg ${style.badgeBg} text-white font-extrabold text-base flex items-center justify-center shrink-0`}
                  >
                    {card.number}
                  </span>
                  <div>
                    <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-500">
                      {t('landing.impact.sdgLabel')} {card.number}
                    </div>
                    <h3 className="text-base font-bold text-slate-900">{card.title}</h3>
                  </div>
                </div>

                <ul className="space-y-2">
                  {card.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm text-slate-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-2 shrink-0" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>

        <p className="mt-6 text-xs text-slate-500 max-w-3xl leading-relaxed">
          {t('landing.impact.disclaimer')}
        </p>
      </div>
    </section>
  )
}
