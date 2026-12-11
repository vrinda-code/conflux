import { Activity, AlertTriangle, CalendarCheck, MapPin, Pencil } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage } from '../api/client'
import { useAlerts, useLocations, useResources, useStats } from '../hooks/useApiData'
import type { Alert } from '../types'

export default function Operations() {
  const stats = useStats()
  const locations = useLocations()
  const resources = useResources()
  const alerts = useAlerts()

  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [severity, setSeverity] = useState<Alert['severity']>('warning')
  const [feedback, setFeedback] = useState('')

  const refreshAll = () => Promise.all([stats.reload(), locations.reload(), resources.reload(), alerts.reload()])

  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn()
      setFeedback('')
      await refreshAll()
    } catch (e) {
      setFeedback(errorMessage(e))
    }
  }

  const toggleLocation = (id: string, available: boolean) =>
    run(() => api.patch(`/locations/${id}`, { available: !available }))
  const toggleResource = (id: string, available: boolean) =>
    run(() => api.patch(`/resources/${id}`, { available: !available }))
  const removeLocation = (id: string, name: string) => {
    if (window.confirm(`Remove "${name}" from the map?`)) run(() => api.delete(`/locations/${id}`))
  }
  const resolve = (id: string) => run(() => api.patch(`/alerts/${id}/resolve`))

  const createAlert = (e: FormEvent) => {
    e.preventDefault()
    run(async () => {
      await api.post('/alerts', { title, message, severity })
      setTitle('')
      setMessage('')
    })
  }

  const s = stats.data

  return (
    <div className="page wide">
      <header className="page-header row">
        <div>
          <p className="eyebrow">NETWORK CONTROL</p>
          <h1>Operations</h1>
          <p className="muted">Monitor and manage locations, resources and alerts across the campus network.</p>
        </div>
        <Link to="/map" className="btn btn-ghost">
          <Pencil size={14} /> Edit pin positions
        </Link>
      </header>

      {feedback && <div className="banner bad">{feedback}</div>}

      <section className="metrics-grid">
        <div className="metric-card">
          <span>LOCATIONS</span>
          <MapPin size={16} />
          <strong>{s ? `${s.availableLocations}/${s.locations}` : '—'}</strong>
          <small>currently available</small>
        </div>
        <div className="metric-card">
          <span>RESOURCES</span>
          <CalendarCheck size={16} />
          <strong>{s ? `${s.availableResources}/${s.resources}` : '—'}</strong>
          <small>{s ? `${s.activeBookings} active bookings` : ''}</small>
        </div>
        <div className={`metric-card${s && s.activeAlerts > 0 ? ' warn' : ''}`}>
          <span>ACTIVE ALERTS</span>
          <AlertTriangle size={16} />
          <strong>{s ? s.activeAlerts : '—'}</strong>
          <small>{s && s.activeAlerts > 0 ? 'Requires attention' : 'All clear'}</small>
        </div>
        <div className="metric-card">
          <span>NETWORK HEALTH</span>
          <Activity size={16} />
          <strong>{s ? `${s.health}%` : '—'}</strong>
          <small>locations + resources available</small>
        </div>
      </section>

      <section className="ops-grid">
        <div className="panel">
          <h2>Locations</h2>
          <div className="list">
            {locations.data.map((l) => (
              <div className="list-row" key={l._id}>
                <div>
                  <strong>{l.name}</strong>
                  <small>{l.type}</small>
                </div>
                <div className="row-actions">
                  <button className={`switch${l.available ? ' on' : ''}`} onClick={() => toggleLocation(l._id, l.available)}>
                    {l.available ? 'Available' : 'Unavailable'}
                  </button>
                  <button className="btn btn-ghost btn-small" onClick={() => removeLocation(l._id, l.name)}>
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="stack">
          <div className="panel">
            <h2>Resources</h2>
            <div className="list">
              {resources.data.map((r) => (
                <div className="list-row" key={r._id}>
                  <div>
                    <strong>{r.name}</strong>
                    <small>
                      {r.location} · {r.seatsLeft}/{r.capacity} free
                    </small>
                  </div>
                  <button className={`switch${r.available ? ' on' : ''}`} onClick={() => toggleResource(r._id, r.available)}>
                    {r.available ? 'Available' : 'Unavailable'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <h2>Alerts</h2>
            <div className="list">
              {alerts.data.length === 0 && <p className="muted">No active alerts.</p>}
              {alerts.data.map((a) => (
                <div className="list-row" key={a._id}>
                  <div>
                    <strong>
                      <span className={`sev ${a.severity}`} /> {a.title}
                    </strong>
                    <small>{a.message}</small>
                  </div>
                  <button className="btn btn-ghost" onClick={() => resolve(a._id)}>
                    Resolve
                  </button>
                </div>
              ))}
            </div>

            <form className="alert-form" onSubmit={createAlert}>
              <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Alert title" maxLength={120} required />
              <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="What should people know?" maxLength={500} required />
              <div className="form-row">
                <select value={severity} onChange={(e) => setSeverity(e.target.value as Alert['severity'])}>
                  <option value="info">Info</option>
                  <option value="warning">Warning</option>
                  <option value="critical">Critical</option>
                </select>
                <button className="btn btn-dark" type="submit">
                  Post alert
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>
    </div>
  )
}
