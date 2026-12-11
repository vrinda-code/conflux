import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

interface Props {
  children: ReactNode
  admin?: boolean
}

export default function ProtectedRoute({ children, admin = false }: Props) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <div className="page-message">Checking your session…</div>
  if (!user) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  if (admin && user.role !== 'admin') {
    return (
      <div className="page-message">
        <h2>Admins only</h2>
        <p>Your account doesn't have access to this page.</p>
      </div>
    )
  }
  return <>{children}</>
}
