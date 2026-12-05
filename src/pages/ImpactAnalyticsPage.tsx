import React from 'react'
import { useTranslation } from 'react-i18next'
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
import { MapPin, Info, Clock } from 'lucide-react'

const STATUS_COLORS: Record<string, string> = {
  Reported: '#94a3b8',
  'Under Verification': '#f59e0b',
  Verified: '#0ea5e9',
  'Cleanup In Progress': '#6366f1',
  Resolved: '#10b981',
}

export const ImpactAnalyticsPage: React.FC = () => {
  const { t } = useTranslation()
  const { analytics, realIncidents, hotspots } = useIncidents()

  const total = analytics?.totalReports ?? realIncidents.length
  const resolved = analytics?.resolvedIncidents ?? 0
  const completionRate = analytics?.completionRatePercent ?? 0
  const avgCleanupHours = analytics?.avgCleanupHours ?? null
  const categoryChartData = analytics?.categoryDistribution ?? []
  const statusChartData = analytics?.statusDistribution ?? []
  const areaDistribution = analytics?.areaDistribution ?? []
  const monthlyTrends = analytics?.monthlyTrends ?? []

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {t('analytics.title')}
          </h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold uppercase tracking-wider border border-emerald-300">
            {t('analytics.badge')}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          {t('analytics.subtitle', { total, hotspots: hotspots.length })}
        </p>
      </div>

      {/* Scientific Measurement Notice */}
      <div className="bg-slate-900 text-white rounded-xl p-4 sm:p-5 border border-slate-800 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-emerald-900/60 text-emerald-400 shrink-0 mt-0.5">
            <Info className="w-5 h-5" />
          </div>
          <div className="space-y-1 text-xs">
            <h4 className="font-bold text-slate-100 text-sm">
              {t('analytics.policyTitle')}
            </h4>
            <p className="text-slate-300 leading-relaxed">
              {t('analytics.policyDesc')}
            </p>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
              {t('analytics.completionRate')}
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-[#1b4332] font-mono">
                {completionRate}%
              </span>
              <span className="text-xs text-slate-500">
                ({resolved}/{total})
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
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              {t('analytics.avgCleanupTime')}
            </span>
            <span className="font-mono font-semibold text-slate-800">
              {avgCleanupHours !== null ? `${avgCleanupHours} hrs` : t('analytics.insufficientData')}
            </span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs md:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              {t('analytics.pipelineBreakdown')}
            </span>
            <span className="text-[10px] font-mono text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              {t('dashboard.trendChartBadge')}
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
                  {t(`enums.statuses.${item.name}`, { defaultValue: item.name })}
                </div>
              </div>
            ))}
          </div>

          <div className="text-[11px] text-slate-400 pt-3 border-t border-slate-100">
            Computed from SQLite incident records.
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="font-bold text-sm text-slate-900">{t('analytics.reportsByCategory')}</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('dashboard.catChartSub')}
              </p>
            </div>
          </div>

          {categoryChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
              {t('dashboard.catChartEmpty')}
            </div>
          ) : (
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
          )}
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="font-bold text-sm text-slate-900">{t('analytics.incidentsByStatus')}</h4>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('analytics.pipelineBreakdown')}
              </p>
            </div>
          </div>

          {total === 0 ? (
            <div className="h-64 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
              {t('dashboard.catChartEmpty')}
            </div>
          ) : (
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
                  <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Monthly Reporting Trends */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h4 className="font-bold text-sm text-slate-900">{t('analytics.monthlyTrends')}</h4>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('dashboard.trendChartSub')}
            </p>
          </div>
        </div>

        {monthlyTrends.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
            {t('dashboard.trendChartEmpty')}
          </div>
        ) : (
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
                  allowDecimals={false}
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
        )}
      </div>

      {/* Area-Wise Distribution Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h4 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-800" />
              <span>{t('analytics.areaDistribution')}</span>
            </h4>
          </div>
        </div>

        {areaDistribution.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            {t('dashboard.catChartEmpty')}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">{t('analytics.areaCol')}</th>
                  <th className="py-3 px-4 text-center">{t('analytics.totalCol')}</th>
                  <th className="py-3 px-4 text-center">{t('analytics.openCol')}</th>
                  <th className="py-3 px-4 text-center">{t('analytics.resolvedCol')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {areaDistribution.map((item, idx) => (
                  <tr key={item.area} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      <span className="font-mono text-slate-400 mr-2">#{idx + 1}</span>
                      {item.area}
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-slate-900">
                      {item.total}
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-amber-700 font-semibold">
                      {item.open}
                    </td>
                    <td className="py-3 px-4 text-center font-mono text-emerald-700 font-semibold">
                      {item.resolved}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
