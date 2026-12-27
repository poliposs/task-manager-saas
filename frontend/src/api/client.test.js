import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, formatDetail, setToken } from './client'

function respond(status, body) {
  return vi.fn().mockResolvedValue({
    status,
    ok: status >= 200 && status < 300,
    json: () => Promise.resolve(body),
  })
}

afterEach(() => vi.unstubAllGlobals())

describe('formatDetail', () => {
  it('passes plain messages through', () => {
    expect(formatDetail('Incorrect email or password')).toBe('Incorrect email or password')
  })

  it('turns FastAPI validation errors into readable text', () => {
    const detail = [
      { loc: ['body', 'title'], msg: 'Value error, Title cannot be blank' },
      { loc: ['body', 'due_date'], msg: 'Input should be a valid date' },
    ]
    expect(formatDetail(detail)).toBe('title: Title cannot be blank; due date: Input should be a valid date')
  })
})

describe('request', () => {
  it('sends the saved token and JSON body', async () => {
    const fetchMock = respond(201, { id: 1 })
    vi.stubGlobal('fetch', fetchMock)
    setToken('abc')

    await api.createTask({ title: 'x' })

    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toMatch(/\/tasks$/)
    expect(options.method).toBe('POST')
    expect(options.headers.Authorization).toBe('Bearer abc')
    expect(JSON.parse(options.body)).toEqual({ title: 'x' })
  })

  it('builds query strings and skips empty values', async () => {
    const fetchMock = respond(200, [])
    vi.stubGlobal('fetch', fetchMock)
    await api.listTasks({ sort: 'due_date', q: '', project_id: null })
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/tasks\?sort=due_date$/)
  })

  it('logs out everywhere when the server rejects the token', async () => {
    vi.stubGlobal('fetch', respond(401, { detail: 'Could not validate credentials' }))
    setToken('expired')
    const onLogout = vi.fn()
    window.addEventListener('auth:logout', onLogout)

    await expect(api.me()).rejects.toMatchObject({ status: 401 })
    expect(localStorage.getItem('taskmanager_token')).toBeNull()
    expect(onLogout).toHaveBeenCalledOnce()
    window.removeEventListener('auth:logout', onLogout)
  })

  it('explains a network failure instead of crashing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(api.listProjects()).rejects.toMatchObject({
      status: 0,
      message: expect.stringContaining('connection'),
    })
  })

  it('returns null for 204 No Content', async () => {
    vi.stubGlobal('fetch', respond(204))
    await expect(api.deleteTask(5)).resolves.toBeNull()
  })
})
