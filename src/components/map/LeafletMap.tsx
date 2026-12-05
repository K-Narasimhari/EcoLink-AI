import React, { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import { HotspotCluster, WasteIncident } from '../../types/incident'
import { CategoryBadge, PriorityBadge, StatusBadge } from '../common/Badge'
import { resolveMediaUrl } from '../../services/api'
import { Link } from 'react-router-dom'
import { ExternalLink, Calendar, MapPin as MapPinIcon } from 'lucide-react'

const MapRecenter: React.FC<{ incidents: WasteIncident[]; hotspots?: HotspotCluster[] }> = ({
  incidents,
  hotspots = [],
}) => {
  const map = useMap()

  useEffect(() => {
    const points: [number, number][] = [
      ...incidents.map((i) => [i.latitude, i.longitude] as [number, number]),
      ...hotspots.map((h) => [h.centerLatitude, h.centerLongitude] as [number, number]),
    ]
    if (points.length === 0) return

    const bounds = L.latLngBounds(points)
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 })
  }, [incidents, hotspots, map])

  return null
}

const createCategoryIcon = (incident: WasteIncident, isSelected = false) => {
  let bgColor = '#10b981'
  let borderColor = '#047857'
  let label = '•'

  if (incident.status === 'Resolved') {
    bgColor = '#059669'
    borderColor = '#047857'
    label = '✓'
  } else if (incident.priority === 'Critical') {
    bgColor = '#e11d48'
    borderColor = '#9f1239'
    label = '!'
  } else if (incident.priority === 'High') {
    bgColor = '#d97706'
    borderColor = '#b45309'
    label = '▲'
  } else if (incident.priority === 'Medium') {
    bgColor = '#0284c7'
    borderColor = '#0369a1'
    label = '●'
  } else {
    bgColor = '#64748b'
    borderColor = '#475569'
    label = '○'
  }

  const size = isSelected ? 38 : 32
  const html = `
    <div style="
      background-color: ${bgColor};
      border: ${isSelected ? `3px solid #fef08a` : `2px solid ${borderColor}`};
      box-shadow: 0 4px 12px ${isSelected ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.3)'};
      width: ${size}px;
      height: ${size}px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      color: white;
      font-weight: bold;
      font-size: ${isSelected ? 16 : 14}px;
      transform: ${isSelected ? 'scale(1.15)' : 'scale(1)'};
      transition: transform 0.2s ease;
      cursor: pointer;
    " class="marker-pin">
      ${label}
    </div>
  `

  return L.divIcon({
    className: 'custom-leaflet-marker',
    html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 2)],
  })
}

const HOTSPOT_COLORS: Record<string, { color: string; fillColor: string }> = {
  Critical: { color: '#be123c', fillColor: '#f43f5e' },
  High: { color: '#b45309', fillColor: '#f59e0b' },
  Medium: { color: '#0369a1', fillColor: '#0ea5e9' },
  Low: { color: '#475569', fillColor: '#94a3b8' },
}

interface LeafletMapProps {
  incidents: WasteIncident[]
  hotspots?: HotspotCluster[]
  selectedIncident?: WasteIncident | null
  onSelectIncident?: (incident: WasteIncident) => void
  center?: [number, number]
  zoom?: number
  height?: string
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  incidents,
  hotspots = [],
  selectedIncident,
  onSelectIncident,
  center = [20.5937, 78.9629],
  zoom = 5,
  height = '560px',
}) => {
  const { t } = useTranslation()
  return (
    <div className="relative w-full rounded-xl overflow-hidden border border-slate-200 shadow-xs" style={{ height }}>
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapRecenter incidents={incidents} hotspots={hotspots} />

        {/* Potential Hotspot Cluster Zones */}
        {hotspots.map((hs) => {
          const style = HOTSPOT_COLORS[hs.priorityLevel] || HOTSPOT_COLORS.Medium
          return (
            <Circle
              key={hs.id}
              center={[hs.centerLatitude, hs.centerLongitude]}
              radius={hs.radiusMeters}
              pathOptions={{
                color: style.color,
                fillColor: style.fillColor,
                fillOpacity: 0.18,
                weight: 2,
                dashArray: '6 4',
              }}
            >
              <Popup>
                <div className="w-64 p-3 space-y-2 text-xs text-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-slate-600">{hs.id}</span>
                    <PriorityBadge priority={hs.priorityLevel} />
                  </div>
                  <h5 className="font-bold text-slate-900">{hs.label}</h5>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] bg-slate-50 p-2 rounded border border-slate-200">
                    <div>
                      {t('map.reports')} <strong>{hs.totalReports}</strong>
                    </div>
                    <div>
                      {t('map.unresolved')} <strong className="text-rose-700">{hs.unresolvedReports}</strong>
                    </div>
                    <div className="col-span-2">
                      {t('map.latest')} {new Date(hs.mostRecentReportAt).toLocaleDateString()}
                    </div>
                    <div className="col-span-2">
                      {hs.isRecurring ? t('map.recurring', { days: hs.recurrenceSpanDays }) : t('map.badge')}
                    </div>
                  </div>
                </div>
              </Popup>
            </Circle>
          )
        })}

        {/* Individual Incident Markers */}
        {incidents.map((incident) => {
          const isSelected = selectedIncident?.id === incident.id
          const icon = createCategoryIcon(incident, isSelected)
          const imgSrc = resolveMediaUrl(incident.imageUrl)

          return (
            <Marker
              key={incident.id}
              position={[incident.latitude, incident.longitude]}
              icon={icon}
              eventHandlers={{
                click: () => {
                  if (onSelectIncident) {
                    onSelectIncident(incident)
                  }
                },
              }}
            >
              <Popup className="incident-popup">
                <div className="w-68 sm:w-72 p-3 space-y-2.5 text-slate-800">
                  {imgSrc && (
                    <div className="w-full h-28 rounded-lg overflow-hidden bg-slate-100">
                      <img
                        src={imgSrc}
                        alt={incident.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[10px] font-mono font-bold text-slate-500">
                        {incident.id}
                      </span>
                      <PriorityBadge priority={incident.priority} />
                    </div>
                    <h5 className="font-bold text-xs text-slate-900 leading-snug">
                      {incident.title}
                    </h5>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <CategoryBadge category={incident.category} />
                    <StatusBadge status={incident.status} />
                  </div>

                  <div className="text-[11px] text-slate-600 space-y-1 pt-1 border-t border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <MapPinIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{incident.locationName}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{new Date(incident.reportedAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                    <span className="text-[10px] font-mono text-slate-500">
                      {incident.isDemoData ? t('map.demoSample') : t('map.persistedReport')}
                    </span>
                    <Link
                      to={`/incidents?id=${incident.id}`}
                      className="text-xs font-semibold text-[#1b4332] hover:text-[#2d6a4f] flex items-center gap-1"
                    >
                      <span>{t('map.manage')}</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>

      <div className="absolute top-3 right-3 z-[1000] bg-white/95 backdrop-blur-xs text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 text-xs shadow-md max-w-xs pointer-events-none hidden sm:block">
        <p className="font-semibold text-slate-900 text-[11px] flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          OpenStreetMap GIS • {hotspots.length} {t('map.potentialHotspotsLabel', { defaultValue: 'Potential Hotspots' })}
        </p>
        <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
          Dashed circles indicate ≥2 real reports within configured radius.
        </p>
      </div>
    </div>
  )
}
