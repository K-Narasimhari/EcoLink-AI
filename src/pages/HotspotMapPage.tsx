import React, { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useIncidents } from '../context/IncidentContext'
import { LeafletMap } from '../components/map/LeafletMap'
import { MapFilterBar } from '../components/map/MapFilterBar'
import { IncidentDetailModal } from '../components/incidents/IncidentDetailModal'
import { PriorityBadge } from '../components/common/Badge'
import {
  WasteCategory,
  IncidentStatus,
  IncidentPriority,
  WasteIncident,
  HotspotCluster,
} from '../types/incident'
import { AlertTriangle, Compass, Info } from 'lucide-react'

export const HotspotMapPage: React.FC = () => {
  const { t } = useTranslation()
  const {
    incidents,
    realIncidents,
    hotspots,
    hotspotRadiusMeters,
    setHotspotRadiusMeters,
    showDemoData,
    setShowDemoData,
  } = useIncidents()

  const [category, setCategory] = useState<WasteCategory | 'All'>('All')
  const [status, setStatus] = useState<IncidentStatus | 'All'>('All')
  const [priority, setPriority] = useState<IncidentPriority | 'All'>('All')
  const [selectedIncident, setSelectedIncident] = useState<WasteIncident | null>(null)
  const [selectedHotspot, setSelectedHotspot] = useState<HotspotCluster | null>(null)

  const filteredIncidents = useMemo(() => {
    return incidents.filter((inc) => {
      const matchCat = category === 'All' || inc.category === category
      const matchStat = status === 'All' || inc.status === status
      const matchPrio = priority === 'All' || inc.priority === priority
      return matchCat && matchStat && matchPrio
    })
  }, [incidents, category, status, priority])

  const handleResetFilters = () => {
    setCategory('All')
    setStatus('All')
    setPriority('All')
  }

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {t('map.title')}
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold uppercase tracking-wider border border-emerald-300">
              {t('map.badge')}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {t('map.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5 bg-white border border-slate-200 px-3 py-1.5 rounded-lg">
            <span className="text-slate-600 font-medium">{t('map.clusterRadius')}</span>
            <select
              value={hotspotRadiusMeters}
              onChange={(e) => setHotspotRadiusMeters(Number(e.target.value))}
              className="font-mono font-semibold text-emerald-800 bg-transparent focus:outline-none cursor-pointer"
            >
              <option value={100}>100 m</option>
              <option value={250}>250 m</option>
              <option value={500}>500 m</option>
              <option value={1000}>1000 m</option>
            </select>
          </label>

          <label className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-1.5 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={showDemoData}
              onChange={(e) => setShowDemoData(e.target.checked)}
              className="rounded text-emerald-700"
            />
            <span className="text-slate-700 font-medium">{t('map.includeDemo')}</span>
          </label>
        </div>
      </div>

      {/* Data Transparency Banner */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-700 flex items-start gap-3">
        <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-slate-900">
            {t('map.policyTitle')}
          </span>{' '}
          {t('map.policyDesc', { count: realIncidents.length, radius: hotspotRadiusMeters })}
        </div>
      </div>

      {/* Filter Bar */}
      <MapFilterBar
        category={category}
        status={status}
        priority={priority}
        onCategoryChange={setCategory}
        onStatusChange={setStatus}
        onPriorityChange={setPriority}
        onReset={handleResetFilters}
        totalCount={incidents.length}
        filteredCount={filteredIncidents.length}
      />

      {/* Interactive Leaflet Map */}
      <div className="relative">
        <LeafletMap
          incidents={filteredIncidents}
          hotspots={hotspots}
          selectedIncident={selectedIncident}
          onSelectIncident={setSelectedIncident}
          height="560px"
        />
      </div>

      {/* Potential Hotspots Inspection Panel */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>{t('map.detectedTitle', { count: hotspots.length })}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {t('map.detectedSub', { radius: hotspotRadiusMeters })}
            </p>
          </div>
          <span className="text-[11px] font-mono text-slate-500">
            {t('map.basedOn', { count: realIncidents.length })}
          </span>
        </div>

        {hotspots.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 space-y-1">
            <Compass className="w-6 h-6 text-slate-300 mx-auto mb-1" />
            <p className="font-semibold text-slate-700">{t('map.noHotspotsTitle')}</p>
            <p>
              {t('map.noHotspotsDesc', { radius: hotspotRadiusMeters })}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {hotspots.map((hs) => (
              <div
                key={hs.id}
                onClick={() => setSelectedHotspot(selectedHotspot?.id === hs.id ? null : hs)}
                className="p-4 hover:bg-slate-50 transition cursor-pointer text-xs space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-700">{hs.id}</span>
                    <PriorityBadge priority={hs.priorityLevel} />
                    {hs.isRecurring && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                        Recurring ({hs.recurrenceSpanDays}d span)
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    {hs.centerLatitude.toFixed(5)}, {hs.centerLongitude.toFixed(5)}
                  </span>
                </div>

                <div className="font-semibold text-slate-900">{hs.label}</div>

                <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600">
                  <span>
                    {t('map.reports')} <strong className="text-slate-900">{hs.totalReports}</strong>
                  </span>
                  <span>
                    {t('map.unresolved')} <strong className="text-rose-700">{hs.unresolvedReports}</strong>
                  </span>
                  <span>
                    {t('map.latest')} <strong>{new Date(hs.mostRecentReportAt).toLocaleString()}</strong>
                  </span>
                  <span>
                    {t('map.oldestOpen')} <strong>{hs.oldestUnresolvedAgeDays}d</strong>
                  </span>
                </div>

                {selectedHotspot?.id === hs.id && (
                  <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-600 space-y-1">
                    <div>
                      <strong>{t('map.linkedIncidents')}</strong> {hs.incidentIds.join(', ')}
                    </div>
                    <div>
                      <strong>{t('map.categories')}</strong>{' '}
                      {Object.entries(hs.categories)
                        .map(([cat, count]) => `${t(`enums.categories.${cat}`, { defaultValue: cat })} (${count})`)
                        .join(', ')}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Incident Detail Modal */}
      <IncidentDetailModal
        isOpen={!!selectedIncident}
        onClose={() => setSelectedIncident(null)}
        incident={selectedIncident}
      />
    </div>
  )
}
