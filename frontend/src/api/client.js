// Single place for every call to the backend API.
export const API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')
const TOKEN_KEY = 'taskmanager_token'
const REQUEST_TIMEOUT_MS = 15_000
// Must match the runtime cache name in vite.config.js
export const API_CACHE = 'api'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

// The service worker caches API responses for offline use. Clear them when
// someone logs in or out, so one person's tasks are never shown to another.
export async function clearApiCache() {
  try {
    if ('caches' in window) await window.caches.delete(API_CACHE)
  } catch {
    // Cache storage can be unavailable (private browsing); nothing to clear then
  }
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

// FastAPI errors are either a string or a list of validation errors
export function formatDetail(detail) {
  if (!detail) return null
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail
      .map((err) => {
        const field = err.loc?.[err.loc.length - 1]
        const message = String(err.msg ?? '').replace(/^Value error, /, '')
        return field && field !== 'body' ? `${field.replaceAll('_', ' ')}: ${message}` : message
      })
      .join('; ')
  }
  return JSON.stringify(detail)
}

async function request(path, { method = 'GET', body, auth = true, signal } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const token = getToken()
  if (auth && token) headers.Authorization = `Bearer ${token}`

  // Give up after a while instead of hanging forever on a weak mobile signal
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  const onCallerAbort = () => controller.abort()
  signal?.addEventListener('abort', onCallerAbort)

  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
  } catch (err) {
    if (signal?.aborted) throw err // the caller cancelled; not an error to show
    const offline = typeof navigator !== 'undefined' && navigator.onLine === false
    throw new ApiError(
      offline
        ? "You're offline. Connect to the internet and try again."
        : "Can't reach the server. Check your connection and try again.",
      0,
    )
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onCallerAbort)
  }

  if (response.status === 204) return null

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    // Expired or invalid token: log the user out everywhere
    if (response.status === 401 && auth) {
      clearToken()
      window.dispatchEvent(new Event('auth:logout'))
    }
    throw new ApiError(
      formatDetail(data?.detail) || `Request failed (HTTP ${response.status})`,
      response.status,
    )
  }
  return data
}

// Build "?a=1&b=2", skipping empty values
function query(params = {}) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== null && value !== undefined && value !== '') search.append(key, value)
  })
  const text = search.toString()
  return text ? `?${text}` : ''
}

export const api = {
  // auth and account
  register: (email, password) =>
    request('/auth/register', { method: 'POST', body: { email, password }, auth: false }),
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password }, auth: false }),
  me: () => request('/auth/me'),
  changePassword: (currentPassword, newPassword) =>
    request('/auth/change-password', {
      method: 'POST',
      body: { current_password: currentPassword, new_password: newPassword },
    }),
  deleteAccount: (password) => request('/auth/me', { method: 'DELETE', body: { password } }),

  // tasks
  listTasks: (params, options) => request(`/tasks${query(params)}`, options),
  createTask: (task) => request('/tasks', { method: 'POST', body: task }),
  updateTask: (id, changes) => request(`/tasks/${id}`, { method: 'PATCH', body: changes }),
  deleteTask: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),

  // projects
  listProjects: (options) => request('/projects', options),
  createProject: (name) => request('/projects', { method: 'POST', body: { name } }),
  renameProject: (id, name) => request(`/projects/${id}`, { method: 'PATCH', body: { name } }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),

  // analytics (library feature)
  analyticsSummary: (params, options) => request(`/analytics/summary${query(params)}`, options),
}
