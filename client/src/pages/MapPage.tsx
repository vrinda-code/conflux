import { ExternalLink, Pencil, Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import CampusMap from '../components/CampusMap'
import { useAuth } from '../context/useAuth'
import { useLocations } from '../hooks/useApiData'
import { useWalkingRoute } from '../hooks/useWalkingRoute'
import { categoryColor } from '../lib/categories'
import { CAMPUS_CENTER, haversineKm } from '../lib/geo'
import type { LatLng, Location } from '../types'

export default function MapPage() {
  const { user } = useAuth()
  const { data: locations, setData: setLocations, loading, error } = useLocations()
  const [params, setParams] = useSearchParams()

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [fromId, setFromId] = useState('') // '' = campus gate, 'me' = browser location
  const [myPos, setMyPos] = useState<LatLng | null>(null)
  const [geoMessage, setGeoMessage] = useState('')
  const [editMode, setEditMode] = useState(false)
  const [toast, setToast] = useState('')

  const selectedId = params.get('to')
  const selected = locations.find((l) => l._id === selectedId) ?? null

  const categories = useMemo(() => ['All', ...new Set(locations.map((l) => l.category))], [locations])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return locations.filter(
      (l) =>
        (category === 'All' || l.category === category) &&
        (!q || [l.name, l.type, ...(l.aliases ?? [])].some((s) => s.toLowerCase().includes(q)))
    )
  }, [locations, query, category])

  // Start point: the gate by default, or the user's real position if they ask for it.
  const gate = locations.find((l) => /gate/i.test(l.name)) ?? null
  const fromLocation = locations.find((l) => l._id === fromId) ?? (fromId === '' ? gate : null)
  const origin: LatLng | null =
    fromId === 'me' ? myPos : fromLocation ? [fromLocation.latitude, fromLocation.longitude] : null
  const destination: LatLng | null = selected ? [selected.latitude, selected.longitude] : null

  const { route, loading: routing } = useWalkingRoute(
    editMode || selected?._id === fromLocation?._id ? null : origin,
    editMode ? null : destination
  )

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2500)
    return () => clearTimeout(t)
  }, [toast])

  const locateMe = () => {
    if (!navigator.geolocation) {
      setGeoMessage('Your browser does not support location.')
      return
    }
    setGeoMessage('Finding you…')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const here: LatLng = [pos.coords.latitude, pos.coords.longitude]
        setMyPos(here)
        setFromId('me')
        setGeoMessage(
          haversineKm(here, CAMPUS_CENTER) > 5
            ? "You don't seem to be on campus, so the route may be long. Pick a start point instead."
            : ''
        )
      },
      () => setGeoMessage('Location permission denied. Pick a start point from the list.'),
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const select = (l: Location) => {
    const next = new URLSearchParams(params)
    next.set('to', l._id)
    setParams(next, { replace: true })
  }

  const move = async (id: string, latitude: number, longitude: number) => {
    const previous = locations
    setLocations(locations.map((l) => (l._id === id ? { ...l, latitude, longitude } : l)))
    try {
      await api.patch(`/locations/${id}`, { latitude, longitude })
      setToast('Position saved')
    } catch (e) {
      setLocations(previous)
      setToast(errorMessage(e, 'Could not save position'))
    }
  }

  const osmLink =
    origin && destination
      ? `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${origin[0]}%2C${origin[1]}%3B${destination[0]}%2C${destination[1]}`
      : ''

  return (
    <div className="map-page">
      <aside className="map-sidebar">
        <div className="sidebar-search">
          <Search size={16} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search places"
            aria-label="Search places"
          />
        </div>

        <div className="chip-row">
          {categories.map((c) => (
            <button key={c} className={`chip${category === c ? ' chip-on' : ''}`} onClick={() => setCategory(c)}>
              {c}
            </button>
          ))}
        </div>

        <div className="route-controls">
          <label>
            <small>FROM</small>
            <select value={fromId} onChange={(e) => (e.target.value === 'me' ? locateMe() : setFromId(e.target.value))}>
              <option value="">{gate ? `${gate.name} (default)` : 'Campus centre'}</option>
              <option value="me">My current location</option>
              {locations.map((l) => (
                <option key={l._id} value={l._id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
          {geoMessage && <p className="hint">{geoMessage}</p>}
        </div>

        {user?.role === 'admin' && (
          <label className="edit-toggle">
            <input type="checkbox" checked={editMode} onChange={(e) => setEditMode(e.target.checked)} />
            <Pencil size={14} /> Edit positions (drag pins)
          </label>
        )}

        <div className="place-list">
          {loading && <div className="dropdown-message">Loading locations…</div>}
          {error && <div className="dropdown-message">{error}</div>}
          {!loading && !error && filtered.length === 0 && <div className="dropdown-message">No places found.</div>}
          {filtered.map((l) => (
            <button
              key={l._id}
              className={`place-row${l._id === selectedId ? ' selected' : ''}`}
              onClick={() => select(l)}
            >
              <span className="dot" style={{ background: categoryColor(l.category) }} />
              <span>
                <strong>{l.name}</strong>
                <small>{l.type}</small>
              </span>
              {!l.available && <em>Unavailable</em>}
            </button>
          ))}
        </div>
      </aside>

      <div className="map-stage">
        <CampusMap
          locations={filtered.length ? filtered : locations}
          selectedId={selectedId}
          onSelect={select}
          route={route?.path ?? null}
          origin={origin}
          editable={editMode}
          onMove={move}
        />

        {selected && !editMode && (
          <div className="route-card">
            <p className="eyebrow">{selected.type.toUpperCase()}</p>
            <h3>{selected.name}</h3>
            {selected.description && <p className="muted">{selected.description}</p>}

            {routing ? (
              <p className="muted">Finding the best walking route…</p>
            ) : route ? (
              <>
                <div className="route-stats">
                  <div>
                    <small>DISTANCE</small>
                    <strong>{route.distanceKm < 1 ? `${Math.round(route.distanceKm * 1000)} m` : `${route.distanceKm.toFixed(2)} km`}</strong>
                  </div>
                  <div>
                    <small>WALKING</small>
                    <strong>{route.minutes} min</strong>
                  </div>
                  <div>
                    <small>STATUS</small>
                    <strong>{selected.available ? 'Open' : 'Closed'}</strong>
                  </div>
                </div>
                {route.estimated && <p className="hint">Routing service unreachable, showing a straight-line estimate.</p>}
                {osmLink && (
                  <a href={osmLink} target="_blank" rel="noreferrer" className="view-all">
                    Open in OpenStreetMap <ExternalLink size={12} />
                  </a>
                )}
              </>
            ) : (
              <p className="muted">Choose a different start point to see a route.</p>
            )}
          </div>
        )}

        {editMode && <div className="route-card edit-card">Drag any pin to its exact spot. Changes save automatically.</div>}
        {toast && <div className="toast">{toast}</div>}
      </div>
    </div>
  )
}
