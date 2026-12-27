import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider, useAuth } from './AuthContext'

function WhoAmI() {
  const { user, loading } = useAuth()
  if (loading) return <p>loading</p>
  return <p>{user ? user.email : 'signed out'}</p>
}

const savedUser = { id: 1, email: 'paul@example.com', created_at: '2026-12-01T00:00:00Z' }

afterEach(() => vi.unstubAllGlobals())

describe('AuthProvider', () => {
  it('keeps the saved user when the phone is offline', async () => {
    localStorage.setItem('taskmanager_token', 'abc')
    localStorage.setItem('taskmanager_user', JSON.stringify(savedUser))
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    vi.stubGlobal('fetch', fetchMock)

    render(<AuthProvider><WhoAmI /></AuthProvider>)

    expect(screen.getByText('paul@example.com')).toBeInTheDocument()
    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(screen.getByText('paul@example.com')).toBeInTheDocument()
    expect(localStorage.getItem('taskmanager_token')).toBe('abc')
  })

  it('signs out when the server says the token is no longer valid', async () => {
    localStorage.setItem('taskmanager_token', 'expired')
    localStorage.setItem('taskmanager_user', JSON.stringify(savedUser))
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ status: 401, ok: false, json: () => Promise.resolve({}) }))

    render(<AuthProvider><WhoAmI /></AuthProvider>)

    expect(await screen.findByText('signed out')).toBeInTheDocument()
    expect(localStorage.getItem('taskmanager_user')).toBeNull()
  })

  it('starts signed out without a token', () => {
    render(<AuthProvider><WhoAmI /></AuthProvider>)
    expect(screen.getByText('signed out')).toBeInTheDocument()
  })
})
