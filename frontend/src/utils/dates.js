// Dates are handled as local calendar days ("YYYY-MM-DD"). We never use
// toISOString() for this: it converts to UTC, which can shift the day near midnight.

export function toISODate(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseISODate(iso) {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(iso, days) {
  const date = parseISODate(iso)
  date.setDate(date.getDate() + days)
  return toISODate(date)
}

// Whole days from one date to another (rounding absorbs 23/25-hour daylight-saving days)
export function daysBetween(fromIso, toIso) {
  return Math.round((parseISODate(toIso) - parseISODate(fromIso)) / 86_400_000)
}

export function formatShortDate(iso, today = toISODate()) {
  const sameYear = iso.slice(0, 4) === today.slice(0, 4)
  return parseISODate(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    ...(sameYear ? {} : { year: 'numeric' }),
  })
}

export function formatLongDate(date = new Date()) {
  return date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })
}

export function isOverdue(task, today = toISODate()) {
  return task.status !== 'done' && Boolean(task.due_date) && task.due_date < today
}

/**
 * How to describe a task's due date: a short label and a tone used for colour.
 * tone: 'late' | 'today' | 'soon' | 'later' | 'done' | 'none'
 */
export function describeDue(task, today = toISODate()) {
  if (!task.due_date) return { tone: 'none', label: '' }
  if (task.status === 'done') return { tone: 'done', label: formatShortDate(task.due_date, today) }

  const days = daysBetween(today, task.due_date)
  if (days < -1) return { tone: 'late', label: `${-days} days late` }
  if (days === -1) return { tone: 'late', label: 'Due yesterday' }
  if (days === 0) return { tone: 'today', label: 'Today' }
  if (days === 1) return { tone: 'soon', label: 'Tomorrow' }
  if (days < 7) {
    const weekday = parseISODate(task.due_date).toLocaleDateString(undefined, { weekday: 'long' })
    return { tone: 'soon', label: weekday }
  }
  return { tone: 'later', label: formatShortDate(task.due_date, today) }
}

// The browser's IANA time zone, sent to the analytics API ("Europe/Dublin")
export function localTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}
