import React from 'react'
import { useTranslation } from 'react-i18next'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { WasteIncident, WasteCategory } from '../../types/incident'

interface CategoryDistributionChartProps {
  incidents: WasteIncident[]
}

const CATEGORY_COLORS: Record<WasteCategory, string> = {
  Plastic: '#0284c7', // Sky Blue
  'E-Waste': '#7c3aed', // Purple
  'Mixed Waste': '#78716c', // Stone
  'Organic Waste': '#16a34a', // Emerald
  'Construction Waste': '#d97706', // Amber
  Other: '#475569', // Slate
}

export const CategoryDistributionChart: React.FC<CategoryDistributionChartProps> = ({ incidents }) => {
  const { t } = useTranslation()
  // Aggregate incidents by category
  const categoryCounts: Record<string, number> = {}

  incidents.forEach((inc) => {
    categoryCounts[inc.category] = (categoryCounts[inc.category] || 0) + 1
  })

  const data = Object.entries(categoryCounts).map(([name, value]) => ({
    name,
    value,
    percentage: Math.round((value / incidents.length) * 100),
  }))

  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-1">
          <h4 className="font-bold text-sm text-slate-900">
            {t('dashboard.catChartTitle')}
          </h4>
        </div>
        <p className="text-xs text-slate-500 mb-4">
          {t('dashboard.catChartSub')}
        </p>
      </div>

      {data.length === 0 ? (
        <div className="h-56 flex items-center justify-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-lg">
          {t('dashboard.catChartEmpty')}
        </div>
      ) : (
        <div className="h-56 w-full relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={3}
                dataKey="value"
              >
                {data.map((entry) => (
                  <Cell
                    key={`cell-${entry.name}`}
                    fill={CATEGORY_COLORS[entry.name as WasteCategory] || '#94a3b8'}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value: any, name: any) => [`${value} incidents`, name]}
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#1e293b',
                  color: '#fff',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Legend Grid */}
      <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 text-xs">
        {data.map((item) => (
          <div key={item.name} className="flex items-center justify-between text-slate-600">
            <div className="flex items-center gap-1.5 truncate">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: CATEGORY_COLORS[item.name as WasteCategory] || '#94a3b8' }}
              />
              <span className="truncate">
                {t(`enums.categories.${item.name}`, { defaultValue: item.name })}
              </span>
            </div>
            <span className="font-mono font-semibold text-slate-800 ml-2">
              {item.value} ({item.percentage}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
