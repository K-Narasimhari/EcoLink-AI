import React, { useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'

interface LocationPickerMapProps {
  latitude: number | null
  longitude: number | null
  accuracyMeters?: number | null
  onSelectLocation: (lat: number, lng: number) => void
  height?: string
}

const DEFAULT_CENTER: [number, number] = [20.5937, 78.9629]

const pinIcon = L.divIcon({
  className: 'custom-picker-pin',
  html: `<div style="
    width: 28px;
    height: 28px;
    border-radius: 50% 50% 50% 0;
    background: #1b4332;
    border: 3px solid #ffffff;
    box-shadow: 0 4px 10px rgba(0,0,0,0.35);
    transform: rotate(-45deg);
  "></div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 28],
})

const MapViewSync: React.FC<{ lat: number | null; lng: number | null }> = ({ lat, lng }) => {
  const map = useMap()

  useEffect(() => {
    if (lat !== null && lng !== null && !Number.isNaN(lat) && !Number.isNaN(lng)) {
      map.setView([lat, lng], Math.max(map.getZoom(), 15), { animate: true })
    }
  }, [lat, lng, map])

  return null
}

const MapClickHandler: React.FC<{ onPick: (lat: number, lng: number) => void }> = ({ onPick }) => {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)))
    },
  })
  return null
}

export const LocationPickerMap: React.FC<LocationPickerMapProps> = ({
  latitude,
  longitude,
  accuracyMeters,
  onSelectLocation,
  height = '240px',
}) => {
  const { t } = useTranslation()
  const markerRef = useRef<L.Marker | null>(null)
  const hasCoords =
    latitude !== null &&
    longitude !== null &&
    !Number.isNaN(latitude) &&
    !Number.isNaN(longitude)

  const center: [number, number] = hasCoords
    ? [latitude as number, longitude as number]
    : DEFAULT_CENTER

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current
        if (marker) {
          const pos = marker.getLatLng()
          onSelectLocation(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)))
        }
      },
    }),
    [onSelectLocation]
  )

  return (
    <div
      className="relative w-full rounded-xl overflow-hidden border border-slate-200 shadow-2xs"
      style={{ height }}
    >
      <MapContainer
        center={center}
        zoom={hasCoords ? 15 : 4}
        scrollWheelZoom={true}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapViewSync lat={latitude} lng={longitude} />
        <MapClickHandler onPick={onSelectLocation} />

        {hasCoords && (
          <>
            <Marker
              draggable={true}
              position={[latitude as number, longitude as number]}
              icon={pinIcon}
              ref={markerRef}
              eventHandlers={eventHandlers}
            />
            {accuracyMeters && accuracyMeters > 0 && (
              <Circle
                center={[latitude as number, longitude as number]}
                radius={accuracyMeters}
                pathOptions={{
                  color: '#059669',
                  fillColor: '#10b981',
                  fillOpacity: 0.12,
                  weight: 1.5,
                }}
              />
            )}
          </>
        )}
      </MapContainer>

      <div className="absolute bottom-2 left-2 z-[1000] bg-white/95 backdrop-blur-xs px-2.5 py-1 rounded-md border border-slate-200 text-[10px] text-slate-600 shadow-xs pointer-events-none">
        {t('report.mapHint')}
      </div>
    </div>
  )
}
