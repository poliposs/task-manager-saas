import { BarChart3, ListChecks, UserRound, WifiOff } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useOnlineStatus } from '../hooks/useOnlineStatus'
import BrandMark from './BrandMark'
import UpdatePrompt from './UpdatePrompt'

const NAV = [
  { to: '/tasks', label: 'Tasks', Icon: ListChecks },
  { to: '/dashboard', label: 'Dashboard', Icon: BarChart3 },
  { to: '/account', label: 'Account', Icon: UserRound },
]

// Layout for signed-in pages: top bar on wide screens, tab bar at the bottom on phones
export default function AppShell() {
  const { user } = useAuth()
  const online = useOnlineStatus()

  return (
    <div className="app">
      <a className="skip-link" href="#main">Skip to content</a>

      <header className="topbar">
        <div className="topbar__inner">
          <NavLink to="/tasks" className="brand">
            <BrandMark size={28} />
            <span>Task Manager</span>
          </NavLink>
          <nav className="topbar__nav" aria-label="Main">
            {NAV.map(({ to, label }) => (
              <NavLink key={to} to={to} className="topbar__link">
                {label}
              </NavLink>
            ))}
          </nav>
          <span className="topbar__user">{user?.email}</span>
        </div>
      </header>

      {!online && (
        <div className="offline-banner" role="status">
          <WifiOff size={16} aria-hidden="true" />
          <span>You're offline. You can browse saved tasks; changes need a connection.</span>
        </div>
      )}

      <main id="main" className="app__main">
        <Outlet />
      </main>

      <nav className="tabbar" aria-label="Main">
        {NAV.map(({ to, label, Icon }) => (
          <NavLink key={to} to={to} className="tabbar__link">
            <Icon size={22} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <UpdatePrompt />
    </div>
  )
}
