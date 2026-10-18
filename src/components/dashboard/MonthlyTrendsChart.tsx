import React from 'react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { TrendingUp } from 'lucide-react'

// Demo monthly historical trend points clearly labeled
const DEMO_MONTHLY_TREND = [
  { month: 'May 2026', reports: 12, resolved: 8 },
  { month: 'Jun 2026', reports: 19, resolved: 14 },
  { month: 'Jul 2026', reports: 24, resolved: 18 },
  { month: 'Aug 2026', reports: 31, resolved: 22 },
  { month: 'Sep 2026', reports: 28, resolved: 24 },
  { month: 'Oct 2026 (Demo)', reports: 34, resolved: 27 },
]

export const MonthlyTrendsChart: React.FC = () => {
  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <h4 className="font-bold text-sm text-slate-900">
              Monthly Incident & Remediation Trends
            </h4>
            <TrendingUp className="w-4 h-4 text-emerald-700" />
          </div>
          <span className="text-[10px] font-mono bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded border border-emerald-200 font-semibold">
            Demo Trend
          </span>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          Report volume vs verified cleanup resolutions over preceding operational cycles.
        </p>
      </div>

      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={DEMO_MONTHLY_TREND}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorReports" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#1b4332" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#1b4332" stopOpacity={0.0} />
              </linearGradient>
              <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={{ stroke: '#e2e8f0' }}
              tick={{ fontSize: 11, fill: '#64748b' }}
            />
            <YAxis
              tickLine={false}
              axisLine={{ stroke: '#e2e8f0' }}
              tick={{ fontSize: 11, fill: '#64748b' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#0f172a',
                borderColor: '#1e293b',
                color: '#fff',
                borderRadius: '8px',
                fontSize: '12px',
              }}
            />
            <Area
              type="monotone"
              dataKey="reports"
              name="Waste Incidents Reported"
              stroke="#1b4332"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorReports)"
            />
            <Area
              type="monotone"
              dataKey="resolved"
              name="Verified Cleanups Resolved"
              stroke="#10b981"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorResolved)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1b4332]" />
            Reports Intake
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            Remediations Closed
          </span>
        </div>
        <span className="text-[11px] text-slate-400 italic">
          Calculated from simulated demo activity logs
        </span>
      </div>
    </div>
  )
}
