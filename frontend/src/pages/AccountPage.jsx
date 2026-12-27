import { LogOut } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import InstallSection from '../components/InstallSection'
import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'
import { useToast } from '../context/ToastContext'

const THEMES = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Match device' },
]

function ChangePasswordForm() {
  const showToast = useToast()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    if (next.length < 8) return setError('Use at least 8 characters for the new password.')
    setSaving(true)
    try {
      await api.changePassword(current, next)
      setCurrent('')
      setNext('')
      showToast('Password changed')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="field">
        <label className="field__label" htmlFor="current-password">Current password</label>
        <input id="current-password" type="password" className="form-control" autoComplete="current-password"
          required value={current} onChange={(e) => setCurrent(e.target.value)} />
      </div>
      <div className="field">
        <label className="field__label" htmlFor="new-password">New password</label>
        <input id="new-password" type="password" className="form-control" autoComplete="new-password"
          required minLength={8} value={next} onChange={(e) => setNext(e.target.value)} />
      </div>
      <button type="submit" className="btn btn-outline-primary" disabled={saving}>
        {saving ? 'Changing…' : 'Change password'}
      </button>
    </form>
  )
}

function DeleteAccountForm() {
  const { deleteAccount } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [deleting, setDeleting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    setDeleting(true)
    try {
      await deleteAccount(password)
      navigate('/register', { replace: true })
    } catch (err) {
      setError(err.message)
      setDeleting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <p className="muted">This permanently deletes your account, tasks and projects.</p>
      {error && <div className="form-error" role="alert">{error}</div>}
      <div className="field">
        <label className="field__label" htmlFor="delete-password">Enter your password to confirm</label>
        <input id="delete-password" type="password" className="form-control" autoComplete="current-password"
          required value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <button type="submit" className="btn btn-outline-danger" disabled={deleting || !password}>
        {deleting ? 'Deleting…' : 'Delete my account'}
      </button>
    </form>
  )
}

export default function AccountPage() {
  const { user, logout } = useAuth()
  const { preference, setPreference } = useTheme()
  const navigate = useNavigate()
  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
    : null

  return (
    <div className="page account">
      <header className="page-header">
        <div>
          <h1 className="page-title">Account</h1>
          <p className="page-subtitle">{user?.email}</p>
        </div>
      </header>

      <section className="settings-section" aria-labelledby="install-heading">
        <h2 id="install-heading" className="dash-heading">Phone app</h2>
        <InstallSection />
      </section>

      <section className="settings-section" aria-labelledby="theme-heading">
        <h2 id="theme-heading" className="dash-heading">Appearance</h2>
        <div className="segmented" role="radiogroup" aria-labelledby="theme-heading">
          {THEMES.map((option) => (
            <label key={option.value} className="segmented__option">
              <input
                type="radio"
                name="theme"
                value={option.value}
                checked={preference === option.value}
                onChange={() => setPreference(option.value)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
      </section>

      <section className="settings-section" aria-labelledby="password-heading">
        <h2 id="password-heading" className="dash-heading">Password</h2>
        <ChangePasswordForm />
      </section>

      <section className="settings-section">
        {memberSince && <p className="muted">Member since {memberSince}</p>}
        <button
          type="button"
          className="btn btn-outline-secondary"
          onClick={() => {
            logout()
            navigate('/login')
          }}
        >
          <LogOut size={18} aria-hidden="true" /> Log out
        </button>
      </section>

      <section className="settings-section settings-section--danger" aria-labelledby="delete-heading">
        <h2 id="delete-heading" className="dash-heading">Delete account</h2>
        <DeleteAccountForm />
      </section>
    </div>
  )
}
