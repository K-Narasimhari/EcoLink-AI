import React from 'react'
import { LucideIcon } from 'lucide-react'

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  trend?: {
    value: string
    isPositive?: boolean
    label: string
  }
  icon: LucideIcon
  colorClass?: string
  demoNotice?: boolean
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  trend,
  icon: Icon,
  colorClass = 'bg-emerald-50 text-emerald-800 border-emerald-200',
  demoNotice = true,
}) => {
  return (
    <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs relative overflow-hidden flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            {title}
          </span>
          <div className={`p-2.5 rounded-xl border ${colorClass}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>

        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-extrabold text-slate-900 tracking-tight font-mono">
            {value}
          </span>
          {subtitle && (
            <span className="text-xs text-slate-500 font-medium">
              {subtitle}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
        {trend ? (
          <span className="flex items-center gap-1 font-medium text-slate-600">
            <span className={trend.isPositive ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
              {trend.value}
            </span>
            <span>{trend.label}</span>
          </span>
        ) : (
          <span className="text-slate-400">Status active</span>
        )}

        {demoNotice && (
          <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 font-semibold">
            Demo Metric
          </span>
        )}
      </div>
    </div>
  )
}
