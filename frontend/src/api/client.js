// Single place for every call to the backend API.
const API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/$/, '')
const TOKEN_KEY = 'taskmanager_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

// FastAPI errors are either a string or a list of validation errors
function formatDetail(detail) {
  if (!detail) return null
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail
      .map((err) => {
        const field = err.loc?.[err.loc.length - 1]
        return field ? `${field}: ${err.msg}` : err.msg
      })
      .join('; ')
  }
  return JSON.stringify(detail)
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const token = getToken()
  if (auth && token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError('Cannot reach the server. Please try again.', 0)
  }

  if (response.status === 204) return null

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    // Expired or invalid token: log the user out everywhere
    if (response.status === 401 && auth) {
      clearToken()
      window.dispatchEvent(new Event('auth:logout'))
    }
    throw new ApiError(formatDetail(data?.detail) || `Request failed (HTTP ${response.status})`, response.status)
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
  // auth
  register: (email, password) =>
    request('/auth/register', { method: 'POST', body: { email, password }, auth: false }),
  login: (email, password) =>
    request('/auth/login', { method: 'POST', body: { email, password }, auth: false }),
  me: () => request('/auth/me'),

  // tasks
  listTasks: (filters) => request(`/tasks${query(filters)}`),
  createTask: (task) => request('/tasks', { method: 'POST', body: task }),
  updateTask: (id, changes) => request(`/tasks/${id}`, { method: 'PATCH', body: changes }),
  deleteTask: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),

  // projects
  listProjects: () => request('/projects'),
  createProject: (name) => request('/projects', { method: 'POST', body: { name } }),
  renameProject: (id, name) => request(`/projects/${id}`, { method: 'PATCH', body: { name } }),
  deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),

  // analytics (library feature)
  analyticsSummary: (weeks = 8) => request(`/analytics/summary${query({ weeks })}`),
}