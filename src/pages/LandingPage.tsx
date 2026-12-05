import React from 'react'
import { LandingNavbar } from '../components/landing/LandingNavbar'
import { LandingHero } from '../components/landing/LandingHero'
import { LandingAbout } from '../components/landing/LandingAbout'
import { LandingFeatures } from '../components/landing/LandingFeatures'
import { LandingHowItWorks } from '../components/landing/LandingHowItWorks'
import { LandingImpactSdg } from '../components/landing/LandingImpactSdg'
import { LandingContact, LandingFooter } from '../components/landing/LandingContactFooter'

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      <LandingNavbar />
      <main className="flex-1">
        <LandingHero />
        <LandingAbout />
        <LandingFeatures />
        <LandingHowItWorks />
        <LandingImpactSdg />
        <LandingContact />
      </main>
      <LandingFooter />
    </div>
  )
}
