import React from 'react'
import { useIncidents } from '../context/IncidentContext'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  AreaChart,
  Area,
} from 'recharts'
import { MapPin, Info } from 'lucide-react'

const STATUS_COLORS: Record<string, string> = {
  Reported: '#94a3b8',
  'Under Verification': '#f59e0b',
  Verified: '#0ea5e9',
  'Cleanup In Progress': '#6366f1',
  Resolved: '#10b981',
}

export const ImpactAnalyticsPage: React.FC = () => {
  const { incidents } = useIncidents()

  // 1. Reports by Category
  const categoryAgg: Record<string, number> = {}
  incidents.forEach((inc) => {
    categoryAgg[inc.category] = (categoryAgg[inc.category] || 0) + 1
  })
  const categoryChartData = Object.entries(categoryAgg).map(([name, count]) => ({
    name,
    count,
  }))

  // 2. Incidents by Status
  const statusAgg: Record<string, number> = {
    Reported: 0,
    'Under Verification': 0,
    Verified: 0,
    'Cleanup In Progress': 0,
    Resolved: 0,
  }
  incidents.forEach((inc) => {
    statusAgg[inc.status] = (statusAgg[inc.status] || 0) + 1
  })
  const statusChartData = Object.entries(statusAgg).map(([name, count]) => ({
    name,
    count,
  }))

  // 3. Cleanup Completion Rate
  const total = incidents.length || 1
  const resolved = statusAgg['Resolved'] || 0
  const completionRate = Math.round((resolved / total) * 100)

  // 4. Recurring Incident Locations (Zone Aggregation)
  const zoneAgg: Record<string, { total: number; resolved: number; active: number }> = {}
  incidents.forEach((inc) => {
    const zone = inc.zoneName || 'General Municipal Zone'
    if (!zoneAgg[zone]) {
      zoneAgg[zone] = { total: 0, resolved: 0, active: 0 }
    }
    zoneAgg[zone].total += 1
    if (inc.status === 'Resolved') {
      zoneAgg[zone].resolved += 1
    } else {
      zoneAgg[zone].active += 1
    }
  })
  const recurringLocationsData = Object.entries(zoneAgg)
    .map(([zone, data]) => ({
      zone,
      ...data,
      recurrenceRank: data.total,
    }))
    .sort((a, b) => b.total - a.total)

  // 5. Monthly Reporting Trends (Demo historical)
  const monthlyTrends = [
    { month: 'May 2026', reports: 12, resolved: 8 },
    { month: 'Jun 2026', reports: 19, resolved: 14 },
    { month: 'Jul 2026', reports: 24, resolved: 18 },
    { month: 'Aug 2026', reports: 31, resolved: 22 },
    { month: 'Sep 2026', reports: 28, resolved: 24 },
    { month: 'Oct 2026 (Demo)', reports: 34, resolved: 27 },
  ]

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Impact Analytics & Remediation Metrics
          </h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold uppercase tracking-wider border border-emerald-300">
            Calculated Demo Metrics
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Operational statistics, category distributions, hotspot recurrence, and resolution rates.
        </p>
      </div>

      {/* Mandatory Carbon / Tonnage Disclaimer Notice */}
      <div className="bg-slate-900 text-white rounded-xl p-4 sm:p-5 border border-slate-800 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-emerald-900/60 text-emerald-400 shrink-0 mt-0.5">
            <Info className="w-5 h-5" />
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-slate-100 text-sm">
                Environmental Measurement Policy & Prototype Boundaries
              </h4>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 uppercase font-semibold">
                No Simulated Tonnage
              </span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              EcoLink AI presents strictly calculated count metrics (incident counts, status pipelines, completion rates, and zone frequency).
              <strong> In accordance with scientific measurement rigor, we do not fabricate kilograms of waste collected or estimate carbon emissions avoided.</strong>
            </p>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              Real emission offset figures require certified weight slip telemetry from licensed transfer stations, moisture content corrections, and verified Life Cycle Assessment (LCA) emission factor databases.
            </p>
          </div>
        </div>
      </div>

      {/* Completion Rate KPI Card */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs md:col-span-1 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              Cleanup Completion Rate
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-[#1b4332] font-mono">
                {completionRate}%
              </span>
              <span className="text-xs text-slate-500">
                ({resolved} of {total} incidents closed)
              </span>
            </div>
          </div>

          <div className="my-4">
            <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
              <div
                className="bg-emerald-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${completionRate}%` }}
              />
            </div>
          </div>

          <div className="text-[11px] text-slate-500 border-t border-slate-100 pt-3 flex items-center justify-between">
            <span>Verified protocol closures</span>
            <span className="text-emerald-800 font-mono font-semibold">Demo Sandbox</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs md:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Operational Status Pipeline Breakdown
            </span>
            <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              Live State
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 my-auto">
            {statusChartData.map((item) => (
              <div
                key={item.name}
                className="p-3 rounded-lg border border-slate-200 bg-slate-50 text-center"
              >
                <div className="text-2xl font-bold font-mono text-slate-900">
                  {item.count}
                </div>
                <div className="text-[10px] text-slate-500 uppercase font-semibold mt-1">
                  {item.name}
                </div>
              </div>
            ))}
          </div>

          <div className="text-[11px] text-slate-400 pt-3 border-t border-slate-100">
            Total active lifecycle states dynamically recomputed from current local demo store.
          </div>
        </div>
      </div>

      {/* Row 1: Reports by Category & Incidents by Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Reports by Category Bar Chart */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="font-bold text-sm text-slate-900">Reports by Waste Category</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Relative volume of cataloged waste material types.
              </p>
            </div>
            <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              Demo Data
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={categoryChartData}
                margin={{ top: 10, right: 10, left: -20, bottom: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="name"
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  angle={-15}
                  textAnchor="end"
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip
                  formatter={(val: any) => [`${val} Reports`, 'Count']}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#1e293b',
                    color: '#fff',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="count" fill="#1b4332" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Incidents by Status Donut Chart */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="font-bold text-sm text-slate-900">Incidents by Remediation Status</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Distribution across triage, verification, and closure stages.
              </p>
            </div>
            <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              Demo Data
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="count"
                >
                  {statusChartData.map((entry) => (
                    <Cell
                      key={`cell-${entry.name}`}
                      fill={STATUS_COLORS[entry.name] || '#94a3b8'}
                    />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any, name: any) => [`${val} Incidents`, name]}
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#1e293b',
                    color: '#fff',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  wrapperStyle={{ fontSize: '11px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Monthly Reporting Trends Area Chart */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="font-bold text-sm text-slate-900">Monthly Incident Reporting Trends</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Historical reporting velocity and remediation throughput over time.
            </p>
          </div>
          <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            Simulated Trendline
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={monthlyTrends}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="analyticsReports" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1b4332" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#1b4332" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="analyticsResolved" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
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
                name="Incidents Reported"
                stroke="#1b4332"
                strokeWidth={2}
                fill="url(#analyticsReports)"
              />
              <Area
                type="monotone"
                dataKey="resolved"
                name="Cleanups Resolved"
                stroke="#10b981"
                strokeWidth={2}
                fill="url(#analyticsResolved)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recurring Incident Locations / Hotspot Zones */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-800" />
              <span>Recurring Incident Locations & Municipal Sectors</span>
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Identifies chronic dumping hotzones requiring camera surveillance or increased bin infrastructure.
            </p>
          </div>
          <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
            Zone Recurrence
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Municipal Sector / Hotspot Zone</th>
                <th className="py-3 px-4 text-center">Total Reports</th>
                <th className="py-3 px-4 text-center">Active Open</th>
                <th className="py-3 px-4 text-center">Resolved Clean</th>
                <th className="py-3 px-4">Recurrence Vulnerability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {recurringLocationsData.map((item, idx) => (
                <tr key={item.zone} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-[10px] font-mono font-bold">
                        #{idx + 1}
                      </span>
                      <span>{item.zone}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-center font-mono font-bold text-slate-900">
                    {item.total}
                  </td>
                  <td className="py-3 px-4 text-center font-mono text-amber-700 font-semibold">
                    {item.active}
                  </td>
                  <td className="py-3 px-4 text-center font-mono text-emerald-700 font-semibold">
                    {item.resolved}
                  </td>
                  <td className="py-3 px-4">
                    <div className="w-36 bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          item.total >= 3
                            ? 'bg-rose-500'
                            : item.total >= 2
                            ? 'bg-amber-500'
                            : 'bg-emerald-500'
                        }`}
                        style={{ width: `${Math.min(100, (item.total / 4) * 100)}%` }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
