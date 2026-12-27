import { describe, expect, it } from 'vitest'
import { countQuickFilters, matchesQuickFilter, matchesSearch, openTasksFirst } from './tasks'

const TODAY = '2026-12-16'
const tasks = [
  { id: 1, title: 'Late essay', status: 'todo', due_date: '2026-12-14' },
  { id: 2, title: 'Today', status: 'in_progress', due_date: TODAY },
  { id: 3, title: 'In six days', status: 'todo', due_date: '2026-12-22' },
  { id: 4, title: 'In seven days', status: 'todo', due_date: '2026-12-23' },
  { id: 5, title: 'Finished', status: 'done', due_date: TODAY, description: 'Essay notes' },
  { id: 6, title: 'Someday', status: 'todo', due_date: null },
]
const ids = (filter) => tasks.filter((t) => matchesQuickFilter(t, filter, TODAY)).map((t) => t.id)

describe('quick filters', () => {
  it('Today only shows open tasks due today', () => expect(ids('today')).toEqual([2]))
  it('Next 7 days includes today and the next six days', () => expect(ids('upcoming')).toEqual([2, 3]))
  it('Overdue shows open tasks due before today', () => expect(ids('overdue')).toEqual([1]))
  it('Done shows finished tasks', () => expect(ids('done')).toEqual([5]))
  it('All shows everything', () => expect(ids('all')).toHaveLength(tasks.length))

  it('counts each filter', () => {
    expect(countQuickFilters(tasks, TODAY)).toEqual({ all: 6, today: 1, upcoming: 2, overdue: 1, done: 1 })
  })
})

describe('matchesSearch', () => {
  it('matches title or description, ignoring case and surrounding spaces', () => {
    expect(tasks.filter((t) => matchesSearch(t, '  ESSAY ')).map((t) => t.id)).toEqual([1, 5])
    expect(matchesSearch(tasks[0], '')).toBe(true)
  })
})

describe('openTasksFirst', () => {
  it('moves finished tasks to the end without reordering the rest', () => {
    const ordered = openTasksFirst([tasks[4], tasks[0], tasks[1]])
    expect(ordered.map((t) => t.id)).toEqual([1, 2, 5])
  })
})
