import React from 'react'
import { useTranslation } from 'react-i18next'
import { Filter, RotateCcw } from 'lucide-react'
import { WasteCategory, IncidentStatus, IncidentPriority } from '../../types/incident'

interface MapFilterBarProps {
  category: WasteCategory | 'All'
  status: IncidentStatus | 'All'
  priority: IncidentPriority | 'All'
  onCategoryChange: (cat: WasteCategory | 'All') => void
  onStatusChange: (stat: IncidentStatus | 'All') => void
  onPriorityChange: (prio: IncidentPriority | 'All') => void
  onReset: () => void
  totalCount: number
  filteredCount: number
}

const CATEGORIES: (WasteCategory | 'All')[] = [
  'All',
  'Plastic',
  'E-Waste',
  'Mixed Waste',
  'Organic Waste',
  'Construction Waste',
  'Other',
]

const STATUSES: (IncidentStatus | 'All')[] = [
  'All',
  'Reported',
  'Under Verification',
  'Verified',
  'Cleanup In Progress',
  'Resolved',
]

const PRIORITIES: (IncidentPriority | 'All')[] = ['All', 'Critical', 'High', 'Medium', 'Low']

export const MapFilterBar: React.FC<MapFilterBarProps> = ({
  category,
  status,
  priority,
  onCategoryChange,
  onStatusChange,
  onPriorityChange,
  onReset,
  totalCount,
  filteredCount,
}) => {
  const { t } = useTranslation()
  const isFiltered = category !== 'All' || status !== 'All' || priority !== 'All'

  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs mb-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500 font-semibold uppercase tracking-wider text-[11px] mr-1">
            <Filter className="w-3.5 h-3.5 text-emerald-800" />
            <span>{t('map.filters')}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <label className="text-slate-600 font-medium">{t('report.categoryLabel')}:</label>
            <select
              value={category}
              onChange={(e) => onCategoryChange(e.target.value as WasteCategory | 'All')}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600 cursor-pointer text-xs"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? t('map.allCategories') : t(`enums.categories.${cat}`, { defaultValue: cat })}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <label className="text-slate-600 font-medium">{t('admin.colStatus')}:</label>
            <select
              value={status}
              onChange={(e) => onStatusChange(e.target.value as IncidentStatus | 'All')}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600 cursor-pointer text-xs"
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st === 'All' ? t('map.allStatuses') : t(`enums.statuses.${st}`, { defaultValue: st })}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <label className="text-slate-600 font-medium">{t('report.priorityLabel')}:</label>
            <select
              value={priority}
              onChange={(e) => onPriorityChange(e.target.value as IncidentPriority | 'All')}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600 cursor-pointer text-xs"
            >
              {PRIORITIES.map((pr) => (
                <option key={pr} value={pr}>
                  {pr === 'All' ? t('map.allPriorities') : t(`enums.priorities.${pr}`, { defaultValue: pr })}
                </option>
              ))}
            </select>
          </div>

          {isFiltered && (
            <button
              onClick={onReset}
              className="text-slate-500 hover:text-slate-800 flex items-center gap-1 text-xs px-2 py-1 hover:bg-slate-100 rounded-md transition cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{t('common.reset')}</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-600 border-t md:border-t-0 pt-2 md:pt-0">
          <span className="font-mono bg-slate-100 px-2 py-1 rounded text-slate-700">
            {t('map.showing', { filtered: filteredCount, total: totalCount })}
          </span>

          {/* Quick Marker Legend */}
          <div className="hidden xl:flex items-center gap-2 text-[11px] text-slate-500 pl-2 border-l border-slate-200">
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
              Critical
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              High
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
              Medium/Low
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
              Resolved
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
