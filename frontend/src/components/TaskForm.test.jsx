import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { addDays, toISODate } from '../utils/dates'
import TaskForm from './TaskForm'

const projects = [{ id: 3, name: 'College' }]

describe('TaskForm', () => {
  it('creates a task with a quick due date and project', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue()
    render(<TaskForm task={null} projects={projects} onSave={onSave} />)

    await user.type(screen.getByLabelText('Title'), '  Submit report ')
    await user.click(screen.getByRole('button', { name: 'Tomorrow' }))
    await user.click(screen.getByRole('radio', { name: 'High' }))
    await user.selectOptions(screen.getByLabelText('Project'), 'College')
    await user.click(screen.getByRole('button', { name: 'Add task' }))

    expect(onSave).toHaveBeenCalledWith({
      title: 'Submit report',
      description: null,
      status: 'todo',
      priority: 'high',
      due_date: addDays(toISODate(), 1),
      project_id: 3,
    })
  })

  it('asks for a title instead of saving a blank task', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()
    render(<TaskForm task={null} projects={[]} onSave={onSave} />)

    await user.click(screen.getByRole('button', { name: 'Add task' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Give the task a title.')
    expect(onSave).not.toHaveBeenCalled()
  })

  it('shows the error from the server and lets the user try again', async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockRejectedValue(new Error('Project not found'))
    render(<TaskForm task={null} projects={[]} onSave={onSave} />)

    await user.type(screen.getByLabelText('Title'), 'x')
    await user.click(screen.getByRole('button', { name: 'Add task' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Project not found')
    expect(screen.getByRole('button', { name: 'Add task' })).toBeEnabled()
  })

  it('asks for a second tap before deleting', async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn().mockResolvedValue()
    const task = { id: 9, title: 'Old', description: null, status: 'todo', priority: 'medium', due_date: null, project_id: null }
    render(<TaskForm task={task} projects={[]} onSave={vi.fn()} onDelete={onDelete} />)

    await user.click(screen.getByRole('button', { name: 'Delete task' }))
    expect(onDelete).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Tap again to delete' }))
    expect(onDelete).toHaveBeenCalledWith(task)
  })
})
