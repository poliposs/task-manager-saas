import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Shared navigation bar shown on every page
export default function NavBar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  const linkClass = ({ isActive }) => `nav-link${isActive ? ' active fw-semibold' : ''}`

  return (
    <nav className="navbar navbar-expand navbar-dark bg-primary mb-4">
      <div className="container">
        <Link className="navbar-brand fw-bold" to={user ? '/tasks' : '/login'}>
          ✓ Task Manager
        </Link>

        {user ? (
          <>
            <ul className="navbar-nav me-auto">
              <li className="nav-item">
                <NavLink className={linkClass} to="/tasks">Tasks</NavLink>
              </li>
              <li className="nav-item">
                <NavLink className={linkClass} to="/dashboard">Dashboard</NavLink>
              </li>
            </ul>
            <span className="navbar-text text-white-50 me-3 d-none d-md-inline">{user.email}</span>
            <button className="btn btn-outline-light btn-sm" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <ul className="navbar-nav ms-auto">
            <li className="nav-item">
              <NavLink className={linkClass} to="/login">Log in</NavLink>
            </li>
            <li className="nav-item">
              <NavLink className={linkClass} to="/register">Register</NavLink>
            </li>
          </ul>
        )}
      </div>
    </nav>
  )
}