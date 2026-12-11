import { Bike, Bus, CalendarCheck, Zap } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { useAuth } from '../context/useAuth'
import { useResources } from '../hooks/useApiData'
import type { Booking } from '../types'

const ICONS: Record<string, ReactNode> = {
  Shuttle: <Bus size={20} />,
  'EV Charging': <Zap size={20} />,
  'Bike Station': <Bike size={20} />,
}

export default function Resources() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data: resources, loading, error, reload } = useResources()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [busyId, setBusyId] = useState('')
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null)

  const loadBookings = useCallback(async () => {
    if (!user) {
      setBookings([])
      return
    }
    try {
      setBookings((await api.get('/bookings/mine')).data.data)
    } catch {
      /* the list is non-essential, ignore */
    }
  }, [user])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadBookings()
  }, [loadBookings])

  const book = async (resourceId: string) => {
    if (!user) return navigate('/login', { state: { from: '/resources' } })
    setBusyId(resourceId)
    setMessage(null)
    try {
      await api.post('/bookings', { resourceId, seats: 1 })
      setMessage({ text: 'Booked. See it under “My bookings”.', ok: true })
      await Promise.all([reload(), loadBookings()])
    } catch (e) {
      setMessage({ text: errorMessage(e, 'Booking failed'), ok: false })
    } finally {
      setBusyId('')
    }
  }

  const cancel = async (id: string) => {
    setBusyId(id)
    try {
      await api.patch(`/bookings/${id}/cancel`)
      await Promise.all([reload(), loadBookings()])
    } catch (e) {
      setMessage({ text: errorMessage(e, 'Could not cancel'), ok: false })
    } finally {
      setBusyId('')
    }
  }

  const active = bookings.filter((b) => b.status === 'active')
  const alreadyBooked = new Set(active.map((b) => b.resource?._id))

  return (
    <div className="page">
      <header className="page-header">
        <p className="eyebrow">SHARED RESOURCES</p>
        <h1>Book a ride, a bike or a charger.</h1>
        <p className="muted">Live availability across campus. Sign in to reserve.</p>
      </header>

      {message && <div className={`banner ${message.ok ? 'ok' : 'bad'}`}>{message.text}</div>}

      {loading ? (
        <div className="page-message">Loading resources…</div>
      ) : error ? (
        <div className="page-message">{error}</div>
      ) : (
        <div className="resource-grid">
          {resources.map((r) => {
            const pct = r.capacity ? Math.round((r.seatsLeft / r.capacity) * 100) : 0
            const mine = alreadyBooked.has(r._id)
            const full = r.seatsLeft === 0
            return (
              <article className="resource-card" key={r._id}>
                <div className="resource-top">
                  <span className="icon-box">{ICONS[r.type] ?? <CalendarCheck size={20} />}</span>
                  <span className={`status ${r.available ? 'ok' : 'bad'}`}>
                    {r.available ? 'Available' : 'Unavailable'}
                  </span>
                </div>
                <h3>{r.name}</h3>
                <p className="muted">
                  {r.type} · {r.location}
                </p>

                <div className="meter" aria-hidden>
                  <span style={{ width: `${pct}%` }} />
                </div>
                <p className="meter-label">
                  {r.seatsLeft} of {r.capacity} free
                </p>

                <button
                  className="btn btn-dark"
                  disabled={!r.available || full || mine || busyId === r._id}
                  onClick={() => book(r._id)}
                >
                  {mine ? 'Booked' : full ? 'Full' : busyId === r._id ? 'Booking…' : 'Book now'}
                </button>
              </article>
            )
          })}
        </div>
      )}

      <section className="section-tight">
        <h2>My bookings</h2>
        {!user ? (
          <p className="muted">
            <Link to="/login" state={{ from: '/resources' }}>Sign in</Link> to see your bookings.
          </p>
        ) : active.length === 0 ? (
          <p className="muted">No active bookings yet.</p>
        ) : (
          <div className="list">
            {active.map((b) => (
              <div className="list-row" key={b._id}>
                <div>
                  <strong>{b.resource?.name ?? 'Removed resource'}</strong>
                  <small>
                    {b.resource?.location} · booked {new Date(b.createdAt).toLocaleString()}
                  </small>
                </div>
                <button className="btn btn-ghost" disabled={busyId === b._id} onClick={() => cancel(b._id)}>
                  Cancel
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
