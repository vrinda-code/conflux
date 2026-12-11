import { ArrowRight, Bike, MapPinned, MessageCircle, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CampusMap from '../components/CampusMap'
import { useAlerts, useLocations, useStats } from '../hooks/useApiData'

export default function Home() {
  const navigate = useNavigate()
  const { data: locations, loading, error } = useLocations()
  const { data: stats } = useStats()
  const { data: alerts } = useAlerts()
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return locations.slice(0, 6)
    return locations
      .filter((l) => [l.name, l.type, ...(l.aliases ?? [])].some((s) => s.toLowerCase().includes(q)))
      .slice(0, 6)
  }, [locations, query])

  return (
    <>
      {alerts.length > 0 && (
        <div className="notice-bar">
          <strong>{alerts[0].title}</strong>
          <span>{alerts[0].message}</span>
        </div>
      )}

      <section className="hero">
        <div className="hero-content">
          <p className="eyebrow">YOUR CAMPUS, CONNECTED</p>
          <h1>
            Move through your
            <br />
            campus <span>effortlessly.</span>
          </h1>
          <p className="hero-description">
            Walking routes on real OpenStreetMap data, shared shuttles, bikes and EV charging you can book,
            and an assistant that knows where everything is.
          </p>

          <div className="search-wrap">
            <div className="search-card">
              <Search size={18} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setFocused(true)}
                onBlur={() => setTimeout(() => setFocused(false), 150)}
                placeholder="Where do you want to go?"
                aria-label="Search destination"
              />
              <button
                className="btn btn-dark"
                onClick={() => (matches[0] ? navigate(`/map?to=${matches[0]._id}`) : navigate('/map'))}
              >
                Explore <ArrowRight size={15} />
              </button>
            </div>

            {focused && (
              <div className="dropdown">
                {loading && <div className="dropdown-message">Loading locations…</div>}
                {error && <div className="dropdown-message">{error}</div>}
                {!loading && !error && matches.length === 0 && (
                  <div className="dropdown-message">No places match “{query}”.</div>
                )}
                {matches.map((l) => (
                  <Link key={l._id} to={`/map?to=${l._id}`} className="dropdown-item">
                    <strong>{l.name}</strong>
                    <span>{l.type}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="hero-visual">
          <CampusMap locations={locations} scrollZoom={false} />
        </div>
      </section>

      <section className="stat-strip">
        <div>
          <strong>{stats ? stats.locations : '—'}</strong>
          <span>Places mapped</span>
        </div>
        <div>
          <strong>{stats ? stats.resources : '—'}</strong>
          <span>Shared resources</span>
        </div>
        <div>
          <strong>{stats ? stats.activeBookings : '—'}</strong>
          <span>Active bookings</span>
        </div>
        <div>
          <strong>{stats ? `${stats.health}%` : '—'}</strong>
          <span>Network health</span>
        </div>
      </section>

      <section className="section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">QUICK ACCESS</p>
            <h2>Go somewhere familiar.</h2>
          </div>
          <Link to="/map" className="view-all">
            View all on map →
          </Link>
        </div>

        {loading ? (
          <div className="page-message">Loading locations…</div>
        ) : error ? (
          <div className="page-message">{error}. Is the API running?</div>
        ) : (
          <div className="place-grid">
            {locations.slice(0, 8).map((l, i) => (
              <Link to={`/map?to=${l._id}`} className="place-card" key={l._id}>
                <div className="place-number">{String(i + 1).padStart(2, '0')}</div>
                <h3>{l.name}</h3>
                <p>{l.type}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="feature-grid">
          <Link to="/map" className="feature">
            <MapPinned size={22} />
            <h3>Navigate</h3>
            <p>Pick a start and a destination and get a real walking route with distance and time.</p>
          </Link>
          <Link to="/resources" className="feature">
            <Bike size={22} />
            <h3>Book resources</h3>
            <p>Reserve a shuttle seat, a bike or an EV charging slot before you head out.</p>
          </Link>
          <div className="feature">
            <MessageCircle size={22} />
            <h3>Ask the assistant</h3>
            <p>Use the chat button in the corner to ask where things are or what's available right now.</p>
          </div>
        </div>
      </section>
    </>
  )
}
