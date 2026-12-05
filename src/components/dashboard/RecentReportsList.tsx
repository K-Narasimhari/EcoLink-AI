import React from 'react'
import { useTranslation } from 'react-i18next'
import { WasteIncident } from '../../types/incident'
import { CategoryBadge, PriorityBadge, StatusBadge } from '../common/Badge'
import { Link } from 'react-router-dom'
import { resolveMediaUrl } from '../../services/api'
import { ArrowRight, MapPin, Calendar } from 'lucide-react'

interface RecentReportsListProps {
  incidents: WasteIncident[]
  onSelectIncident: (incident: WasteIncident) => void
}

export const RecentReportsList: React.FC<RecentReportsListProps> = ({
  incidents,
  onSelectIncident,
}) => {
  const { t } = useTranslation()
  const recent = incidents.slice(0, 5)

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between">
      <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-bold text-sm text-slate-900">{t('dashboard.recentTitle')}</h4>
            <span className="text-[10px] font-mono bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded border border-emerald-200 font-semibold">
              {t('dashboard.liveFeed')}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('dashboard.recentSub')}
          </p>
        </div>

        <Link
          to="/incidents"
          className="text-xs font-semibold text-[#1b4332] hover:text-[#2d6a4f] flex items-center gap-1 shrink-0"
        >
          <span>{t('dashboard.viewAll', { count: incidents.length })}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="divide-y divide-slate-100">
        {recent.map((incident) => (
          <div
            key={incident.id}
            onClick={() => onSelectIncident(incident)}
            className="p-4 hover:bg-slate-50 transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
          >
            <div className="flex items-start gap-3">
              {resolveMediaUrl(incident.imageUrl) ? (
                <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-slate-100 border border-slate-200">
                  <img
                    src={resolveMediaUrl(incident.imageUrl)}
                    alt={incident.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-lg bg-emerald-50 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0 border border-emerald-200">
                  {incident.category.slice(0, 2)}
                </div>
              )}

              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono font-bold text-slate-700 text-[11px]">
                    {incident.id}
                  </span>
                  <CategoryBadge category={incident.category} />
                  <PriorityBadge priority={incident.priority} />
                </div>
                <h5 className="font-semibold text-slate-900 line-clamp-1">
                  {incident.title}
                </h5>
                <div className="flex items-center gap-3 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    {incident.locationName}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    {new Date(incident.reportedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-1 shrink-0">
              <StatusBadge status={incident.status} />
              <span className="text-[10px] text-slate-400">
                {t('dashboard.reporter')}: {incident.reporterName.split(' ')[0]}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
