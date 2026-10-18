import React, { useState } from 'react'
import { X, ShieldCheck } from 'lucide-react'

interface DisclaimerBannerProps {
  compact?: boolean
}

export const DisclaimerBanner: React.FC<DisclaimerBannerProps> = ({ compact = false }) => {
  const [dismissed, setDismissed] = useState(false)

  if (dismissed) return null

  if (compact) {
    return (
      <div className="bg-emerald-900 text-emerald-100 text-xs px-4 py-1.5 flex items-center justify-between border-b border-emerald-800">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-emerald-800 text-emerald-200 font-mono text-[10px] uppercase font-bold tracking-wider">
            Prototype Demo
          </span>
          <span className="text-emerald-100">
            EcoLink AI prototype simulation mode. Sample records are synthetic demo data and not actual environmental observations.
          </span>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-emerald-300 hover:text-white ml-2 p-0.5 rounded cursor-pointer"
          title="Dismiss banner"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    )
  }

  return (
    <div className="bg-slate-900 text-white rounded-xl p-4 border border-slate-800 shadow-sm mb-6">
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-lg bg-emerald-900/60 text-emerald-400 shrink-0 mt-0.5">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h4 className="font-semibold text-sm text-slate-100">Prototype Environment Notice</h4>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Demo Data Mode
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
            EcoLink AI is a prototype web application designed for waste hotspot detection and cleanup intelligence workflows.
            All coordinates, imagery, logs, and metrics shown are simulated demo data for demonstration purposes only.
            AI classification inference is prepared for future endpoint integration and is not active in this frontend demo.
          </p>
        </div>
        <button
          onClick={() => setDismissed(true)}
          className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition cursor-pointer"
          aria-label="Dismiss disclaimer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
