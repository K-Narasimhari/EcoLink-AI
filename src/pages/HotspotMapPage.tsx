import React, { useState, useMemo } from 'react'
import { useIncidents } from '../context/IncidentContext'
import { LeafletMap } from '../components/map/LeafletMap'
import { MapFilterBar } from '../components/map/MapFilterBar'
import { IncidentDetailModal } from '../components/incidents/IncidentDetailModal'
import { WasteCategory, IncidentStatus, IncidentPriority, WasteIncident } from '../types/incident'
import { AlertCircle } from 'lucide-react'

export const HotspotMapPage: React.FC = () => {
  const { incidents } = useIncidents()

  // Filter states
  const [category, setCategory] = useState<WasteCategory | 'All'>('All')
  const [status, setStatus] = useState<IncidentStatus | 'All'>('All')
  const [priority, setPriority] = useState<IncidentPriority | 'All'>('All')
  const [selectedIncident, setSelectedIncident] = useState<WasteIncident | null>(null)

  // Filtered incidents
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
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Interactive Hotspot Map
          </h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900 font-bold uppercase tracking-wider border border-emerald-300">
            OpenStreetMap GIS
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Geographic distribution of waste incidents, cluster density, and remediation markers.
        </p>
      </div>

      {/* Mandatory Geographic Disclaimer Banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900 flex items-start gap-3 shadow-2xs">
        <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-amber-950">
            Demarcation Disclaimer (Demo Spatial Grid):
          </span>{' '}
          Displayed sample incidents are simulated demo data created strictly for platform prototyping and GIS pipeline testing.
          These coordinates represent simulated municipal test points and do not correspond to real environmental dumping sites.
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
          selectedIncident={selectedIncident}
          onSelectIncident={setSelectedIncident}
          height="620px"
        />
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
