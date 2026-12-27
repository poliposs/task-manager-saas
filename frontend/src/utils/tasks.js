import { addDays, isOverdue, toISODate } from './dates'

export const QUICK_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'today', label: 'Today' },
  { id: 'upcoming', label: 'Next 7 days' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'done', label: 'Done' },
]

export const SORT_OPTIONS = [
  { id: 'due_date', label: 'Due date' },
  { id: 'priority', label: 'Priority' },
  { id: 'created', label: 'Newest' },
  { id: 'title', label: 'A to Z' },
]

export function matchesQuickFilter(task, filter, today = toISODate()) {
  const open = task.status !== 'done'
  switch (filter) {
    case 'today':
      return open && task.due_date === today
    case 'upcoming':
      return open && Boolean(task.due_date) && task.due_date >= today && task.due_date <= addDays(today, 6)
    case 'overdue':
      return isOverdue(task, today)
    case 'done':
      return !open
    default:
      return true
  }
}

export function countQuickFilters(tasks, today = toISODate()) {
  return Object.fromEntries(
    QUICK_FILTERS.map(({ id }) => [id, tasks.filter((task) => matchesQuickFilter(task, id, today)).length]),
  )
}

export function matchesSearch(task, text) {
  const needle = text.trim().toLowerCase()
  if (!needle) return true
  return (
    task.title.toLowerCase().includes(needle) ||
    (task.description ?? '').toLowerCase().includes(needle)
  )
}

// Open tasks first, finished ones after, keeping the server's order inside each group
export function openTasksFirst(tasks) {
  return [...tasks.filter((t) => t.status !== 'done'), ...tasks.filter((t) => t.status === 'done')]
}
