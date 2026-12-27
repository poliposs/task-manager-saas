import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout'
import { useAuth } from '../context/AuthContext'

export default function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) return <Navigate to="/tasks" replace />

  async function handleSubmit(event) {
    event.preventDefault()
    setError(null)
    // Checked here for quick feedback; the backend validates everything again
    if (password.length < 8) return setError('Use at least 8 characters for your password.')
    if (password !== confirm) return setError("The passwords don't match.")

    setSubmitting(true)
    try {
      await register(email, password)
      navigate('/tasks')
    } catch (err) {
      setError(err.message)
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Create your account" footer={<>Already have an account? <Link to="/login">Log in</Link></>}>
      {error && <div className="form-error" role="alert">{error}</div>}
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label className="field__label" htmlFor="email">Email</label>
          <input id="email" type="email" className="form-control" required autoComplete="email"
            inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="password">Password</label>
          <input id="password" type="password" className="form-control" required minLength={8}
            autoComplete="new-password" aria-describedby="password-hint"
            value={password} onChange={(e) => setPassword(e.target.value)} />
          <div id="password-hint" className="field__hint">At least 8 characters.</div>
        </div>
        <div className="field">
          <label className="field__label" htmlFor="confirm">Confirm password</label>
          <input id="confirm" type="password" className="form-control" required autoComplete="new-password"
            value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </div>
        <button type="submit" className="btn btn-primary btn-lg w-100" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthLayout>
  )
}
