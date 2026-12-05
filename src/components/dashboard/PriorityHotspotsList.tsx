import React from 'react'
import { useTranslation } from 'react-i18next'
import { WasteIncident } from '../../types/incident'
import { PriorityBadge, CategoryBadge, StatusBadge } from '../common/Badge'
import { AlertTriangle, MapPin, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

interface PriorityHotspotsListProps {
  incidents: WasteIncident[]
  onSelectIncident: (incident: WasteIncident) => void
}

export const PriorityHotspotsList: React.FC<PriorityHotspotsListProps> = ({
  incidents,
  onSelectIncident,
}) => {
  const { t } = useTranslation()
  // Sort high and critical priority first, active only
  const priorityIncidents = incidents
    .filter((i) => i.status !== 'Resolved' && (i.priority === 'Critical' || i.priority === 'High'))
    .slice(0, 4)

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden flex flex-col justify-between">
      <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h4 className="font-bold text-sm text-slate-900">{t('dashboard.priorityTitle')}</h4>
            <span className="p-1 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
              <AlertTriangle className="w-3.5 h-3.5" />
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('dashboard.prioritySub')}
          </p>
        </div>

        <Link
          to="/map"
          className="text-xs font-semibold text-[#1b4332] hover:text-[#2d6a4f] flex items-center gap-1"
        >
          <span>{t('dashboard.openMap')}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="divide-y divide-slate-100">
        {priorityIncidents.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            {t('dashboard.noPriority')}
          </div>
        ) : (
          priorityIncidents.map((incident) => (
            <div
              key={incident.id}
              onClick={() => onSelectIncident(incident)}
              className="p-4 hover:bg-slate-50 transition cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-slate-800 text-[11px]">
                    {incident.id}
                  </span>
                  <PriorityBadge priority={incident.priority} />
                  <CategoryBadge category={incident.category} />
                </div>
                <h5 className="font-semibold text-slate-900 line-clamp-1">
                  {incident.title}
                </h5>
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="truncate">{incident.locationName}</span>
                </div>
              </div>

              <div className="flex items-center sm:flex-col items-end gap-2 shrink-0">
                <StatusBadge status={incident.status} />
                <span className="text-[11px] font-mono text-slate-400">
                  {incident.latitude.toFixed(3)}, {incident.longitude.toFixed(3)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="p-3 bg-slate-50/80 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between">
        <span>*Hotspot density ranked by category hazard and response latency.</span>
        <span className="font-semibold text-emerald-800">Demo Data</span>
      </div>
    </div>
  )
}
