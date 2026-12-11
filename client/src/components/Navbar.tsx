import { Menu, X } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const close = () => setOpen(false)
  const link = ({ isActive }: { isActive: boolean }) => (isActive ? 'active' : '')

  return (
    <nav className="navbar">
      <Link to="/" className="logo" onClick={close}>
        <span className="logo-mark">C</span>
        <span>CONFLUX</span>
      </Link>

      <button className="nav-toggle" aria-label="Toggle menu" onClick={() => setOpen(!open)}>
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      <div className={`nav-menu${open ? ' open' : ''}`}>
        <div className="nav-links">
          <NavLink to="/" end className={link} onClick={close}>Home</NavLink>
          <NavLink to="/map" className={link} onClick={close}>Map</NavLink>
          <NavLink to="/resources" className={link} onClick={close}>Resources</NavLink>
          <NavLink to="/about" className={link} onClick={close}>About</NavLink>
          {user?.role === 'admin' && (
            <NavLink to="/operations" className={link} onClick={close}>Operations</NavLink>
          )}
        </div>

        {user ? (
          <div className="nav-user">
            <span>{user.name.split(' ')[0]}</span>
            <button
              className="btn btn-ghost"
              onClick={() => {
                logout()
                close()
                navigate('/')
              }}
            >
              Sign out
            </button>
          </div>
        ) : (
          <Link to="/login" className="btn btn-dark" onClick={close}>
            Sign in
          </Link>
        )}
      </div>
    </nav>
  )
}
