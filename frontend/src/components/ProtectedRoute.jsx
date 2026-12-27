import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Wrap pages that need a logged-in user
export default function ProtectedRoute() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="page-loading">
        <div className="spinner-border" role="status">
          <span className="visually-hidden">Loading</span>
        </div>
      </div>
    )
  }
  return user ? <Outlet /> : <Navigate to="/login" replace />
}
