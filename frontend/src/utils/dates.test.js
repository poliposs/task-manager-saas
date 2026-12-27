import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, describeDue, isOverdue, toISODate } from './dates'

const TODAY = '2026-12-16'
const task = (fields) => ({ status: 'todo', due_date: null, ...fields })

describe('toISODate', () => {
  it('uses the local calendar day, not UTC', () => {
    // 23:30 local time must stay on the same day whatever the time zone
    expect(toISODate(new Date(2026, 11, 16, 23, 30))).toBe('2026-12-16')
    expect(toISODate(new Date(2026, 0, 1, 0, 15))).toBe('2026-01-01')
  })
})

describe('addDays / daysBetween', () => {
  it('crosses month and year boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3)
  })

  it('counts whole days across a daylight-saving change', () => {
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2)
  })
})

describe('isOverdue', () => {
  it('is only true for unfinished tasks due before today', () => {
    expect(isOverdue(task({ due_date: '2026-12-15' }), TODAY)).toBe(true)
    expect(isOverdue(task({ due_date: TODAY }), TODAY)).toBe(false)
    expect(isOverdue(task({ due_date: '2026-12-15', status: 'done' }), TODAY)).toBe(false)
    expect(isOverdue(task({}), TODAY)).toBe(false)
  })
})

describe('describeDue', () => {
  it.each([
    ['2026-12-10', 'late', '6 days late'],
    ['2026-12-15', 'late', 'Due yesterday'],
    ['2026-12-16', 'today', 'Today'],
    ['2026-12-17', 'soon', 'Tomorrow'],
  ])('describes %s as %s', (due, tone, label) => {
    expect(describeDue(task({ due_date: due }), TODAY)).toEqual({ tone, label })
  })

  it('uses the weekday for dates in the next week', () => {
    const { tone, label } = describeDue(task({ due_date: '2026-12-19' }), TODAY)
    expect(tone).toBe('soon')
    expect(label).toBe(new Date(2026, 11, 19).toLocaleDateString(undefined, { weekday: 'long' }))
  })

  it('uses a short date further ahead, and is never late once done', () => {
    expect(describeDue(task({ due_date: '2027-02-01' }), TODAY).tone).toBe('later')
    expect(describeDue(task({ due_date: '2026-12-01', status: 'done' }), TODAY).tone).toBe('done')
  })

  it('returns no label without a due date', () => {
    expect(describeDue(task({}), TODAY)).toEqual({ tone: 'none', label: '' })
  })
})
