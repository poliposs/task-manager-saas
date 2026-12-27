import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, clearApiCache, clearToken, getToken, setToken } from '../api/client'

const AuthContext = createContext(null)
const USER_KEY = 'taskmanager_user'

// The signed-in user is remembered so the installed app still opens when offline
function readSavedUser() {
  try {
    return getToken() ? JSON.parse(localStorage.getItem(USER_KEY)) : null
  } catch {
    return null
  }
}

function saveUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user))
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSavedUser)
  // Only wait for the server if there's a token but no saved user to show yet
  const [loading, setLoading] = useState(() => Boolean(getToken()) && !readSavedUser())

  const logout = useCallback(() => {
    clearToken()
    localStorage.removeItem(USER_KEY)
    clearApiCache()
    setUser(null)
  }, [])

  // On start-up, check the saved token is still valid
  useEffect(() => {
    if (!getToken()) return
    api
      .me()
      .then((me) => {
        setUser(me)
        saveUser(me)
      })
      .catch((err) => {
        // 401 is handled by the auth:logout event below. Any other failure
        // (usually no connection) keeps the saved user so the app works offline.
        if (err.status === 401) logout()
      })
      .finally(() => setLoading(false))
  }, [logout])

  // The API client fires this when the backend says our token is invalid
  useEffect(() => {
    window.addEventListener('auth:logout', logout)
    return () => window.removeEventListener('auth:logout', logout)
  }, [logout])

  const login = useCallback(async (email, password) => {
    await clearApiCache()
    const { access_token } = await api.login(email, password)
    setToken(access_token)
    const me = await api.me()
    saveUser(me)
    setUser(me)
  }, [])

  const register = useCallback(
    async (email, password) => {
      await api.register(email, password)
      await login(email, password)
    },
    [login],
  )

  const deleteAccount = useCallback(
    async (password) => {
      await api.deleteAccount(password)
      logout()
    },
    [logout],
  )

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
