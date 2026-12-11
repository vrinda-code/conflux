import { useEffect } from 'react'
import { useState } from 'react'
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { categoryColor } from '../lib/categories'
import { CAMPUS_CENTER } from '../lib/geo'
import type { LatLng, Location } from '../types'

const pinIcon = (color: string, active: boolean, dimmed: boolean) =>
  L.divIcon({
    className: 'pin-wrap',
    html: `<span class="pin${active ? ' pin-active' : ''}${dimmed ? ' pin-dim' : ''}" style="--c:${color}"></span>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -12],
  })

interface Props {
  locations: Location[]
  selectedId?: string | null
  onSelect?: (location: Location) => void
  route?: LatLng[] | null
  origin?: LatLng | null
  editable?: boolean
  onMove?: (id: string, lat: number, lng: number) => void
  scrollZoom?: boolean
}

// Tells the parent when the zoom changes, so name labels can appear once you are zoomed in.
function ZoomTracker({ onZoom }: { onZoom: (zoom: number) => void }) {
  const map = useMapEvents({ zoomend: () => onZoom(map.getZoom()) })
  return null
}

function Viewport({ locations, selectedId, route }: Pick<Props, 'locations' | 'selectedId' | 'route'>) {
  const map = useMap()

  // Fit the whole campus when data first arrives.
  useEffect(() => {
    if (!locations.length) return
    map.fitBounds(L.latLngBounds(locations.map((l) => [l.latitude, l.longitude] as LatLng)), {
      padding: [40, 40],
      maxZoom: 18,
    })
    // Only re-fit when the number of locations changes, not on every drag.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locations.length, map])

  useEffect(() => {
    if (route && route.length > 1) {
      map.fitBounds(L.latLngBounds(route), { padding: [60, 60], maxZoom: 18 })
      return
    }
    const target = locations.find((l) => l._id === selectedId)
    if (target) map.flyTo([target.latitude, target.longitude], 18, { duration: 0.8 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, route, map])

  return null
}

export default function CampusMap({
  locations,
  selectedId = null,
  onSelect,
  route = null,
  origin = null,
  editable = false,
  onMove,
  scrollZoom = true,
}: Props) {
  const [zoom, setZoom] = useState(17)
  const showLabels = zoom >= 17

  return (
    <MapContainer
      center={CAMPUS_CENTER}
      zoom={17}
      maxZoom={19}
      scrollWheelZoom={scrollZoom}
      className="map-container"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />

      <ZoomTracker onZoom={setZoom} />
      <Viewport locations={locations} selectedId={selectedId} route={route} />

      {route && route.length > 1 && (
        <>
          <Polyline positions={route} pathOptions={{ color: '#ffffff', weight: 9, opacity: 0.9 }} />
          <Polyline positions={route} pathOptions={{ color: '#171717', weight: 5, opacity: 0.95 }} />
        </>
      )}

      {origin && (
        <CircleMarker
          center={origin}
          radius={9}
          pathOptions={{ color: '#fff', weight: 3, fillColor: '#2563eb', fillOpacity: 1 }}
        >
          <Popup>Start</Popup>
        </CircleMarker>
      )}

      {locations.map((l) => (
        <Marker
          key={l._id}
          position={[l.latitude, l.longitude]}
          icon={pinIcon(categoryColor(l.category), l._id === selectedId, Boolean(selectedId) && l._id !== selectedId)}
          draggable={editable}
          eventHandlers={{
            click: () => onSelect?.(l),
            dragend: (e) => {
              const p = (e.target as L.Marker).getLatLng()
              onMove?.(l._id, p.lat, p.lng)
            },
          }}
        >
          {(showLabels || l._id === selectedId) && (
            <Tooltip permanent direction="right" offset={[12, 0]} className="pin-label">
              {l.name}
            </Tooltip>
          )}
          <Popup>
            <strong>{l.name}</strong>
            <br />
            {l.type}
            {l.description && (
              <>
                <br />
                {l.description}
              </>
            )}
            <br />
            <em>{l.available ? 'Available' : 'Currently unavailable'}</em>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
