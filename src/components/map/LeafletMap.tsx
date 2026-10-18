import React, { useEffect } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import { WasteIncident } from '../../types/incident'
import { CategoryBadge, PriorityBadge, StatusBadge } from '../common/Badge'
import { Link } from 'react-router-dom'
import { ExternalLink, Calendar, MapPin as MapPinIcon } from 'lucide-react'

// Component to dynamically fit bounds or recenter when incidents list changes
const MapRecenter: React.FC<{ incidents: WasteIncident[] }> = ({ incidents }) => {
  const map = useMap()

  useEffect(() => {
    if (incidents.length === 0) return

    const bounds = L.latLngBounds(incidents.map((i) => [i.latitude, i.longitude]))
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 })
  }, [incidents, map])

  return null
}

// Function to generate rich custom Leaflet DivIcons
const createCategoryIcon = (incident: WasteIncident, isSelected = false) => {
  let bgColor = '#10b981' // emerald for resolved
  let borderColor = '#047857'
  let label = '•'

  if (incident.status === 'Resolved') {
    bgColor = '#059669'
    borderColor = '#047857'
    label = '✓'
  } else if (incident.priority === 'Critical') {
    bgColor = '#e11d48' // red
    borderColor = '#9f1239'
    label = '!'
  } else if (incident.priority === 'High') {
    bgColor = '#d97706' // amber
    borderColor = '#b45309'
    label = '▲'
  } else if (incident.priority === 'Medium') {
    bgColor = '#0284c7' // blue
    borderColor = '#0369a1'
    label = '●'
  } else {
    bgColor = '#64748b' // slate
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
    html: html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 2)],
  })
}

interface LeafletMapProps {
  incidents: WasteIncident[]
  selectedIncident?: WasteIncident | null
  onSelectIncident?: (incident: WasteIncident) => void
  center?: [number, number]
  zoom?: number
  height?: string
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  incidents,
  selectedIncident,
  onSelectIncident,
  center = [37.7749, -122.4194],
  zoom = 13,
  height = '560px',
}) => {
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

        <MapRecenter incidents={incidents} />

        {incidents.map((incident) => {
          const isSelected = selectedIncident?.id === incident.id
          const icon = createCategoryIcon(incident, isSelected)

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
                  {/* Photo if available */}
                  {incident.imageUrl && (
                    <div className="w-full h-28 rounded-lg overflow-hidden bg-slate-100">
                      <img
                        src={incident.imageUrl}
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

                  {/* Actions */}
                  <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                    <span className="text-[10px] text-emerald-800 font-medium">
                      Simulated Demo Point
                    </span>
                    <Link
                      to={`/incidents?id=${incident.id}`}
                      className="text-xs font-semibold text-[#1b4332] hover:text-[#2d6a4f] flex items-center gap-1"
                    >
                      <span>Manage</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </Popup>
            </Marker>
          )
        })}
      </MapContainer>

      {/* Floating Demo Notice on Map */}
      <div className="absolute top-3 right-3 z-[1000] bg-white/95 backdrop-blur-xs text-slate-700 px-3 py-1.5 rounded-lg border border-slate-200 text-xs shadow-md max-w-xs pointer-events-none hidden sm:block">
        <p className="font-semibold text-slate-900 text-[11px] flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          Simulated Municipal Test Grid
        </p>
        <p className="text-[10px] text-slate-500 mt-0.5 leading-tight">
          Demo coordinates situated in simulated urban test sectors.
        </p>
      </div>
    </div>
  )
}
