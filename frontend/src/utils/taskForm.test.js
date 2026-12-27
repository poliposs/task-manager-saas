import { describe, expect, it } from 'vitest'
import { toFormValues, toPayload } from './taskForm'

describe('toPayload', () => {
  it('trims text and turns empty fields into null', () => {
    const payload = toPayload({
      title: '  Write report  ',
      description: '   ',
      status: 'todo',
      priority: 'high',
      due_date: '',
      project_id: '',
    })
    expect(payload).toEqual({
      title: 'Write report',
      description: null,
      status: 'todo',
      priority: 'high',
      due_date: null,
      project_id: null,
    })
  })

  it('converts the project id to a number', () => {
    const payload = toPayload({ ...toFormValues(null), title: 'x', project_id: '7' })
    expect(payload.project_id).toBe(7)
  })
})

describe('toFormValues', () => {
  it('turns nulls from the API into empty strings for the inputs', () => {
    const values = toFormValues({
      title: 'A', description: null, status: 'done', priority: 'low', due_date: null, project_id: null,
    })
    expect(values).toMatchObject({ description: '', due_date: '', project_id: '' })
  })

  it('starts a new task from defaults', () => {
    expect(toFormValues(null, { project_id: '3' })).toMatchObject({ title: '', priority: 'medium', project_id: '3' })
  })
})
