import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import TaskItem from './TaskItem'

const TODAY = '2026-12-16'
const base = { id: 1, title: 'Submit report', status: 'todo', priority: 'high', due_date: TODAY, project_id: 3 }

function renderItem(task, handlers = {}) {
  const onToggle = handlers.onToggle ?? vi.fn()
  const onOpen = handlers.onOpen ?? vi.fn()
  render(
    <ul>
      <TaskItem task={task} project={{ id: 3, name: 'College' }} today={TODAY} onToggle={onToggle} onOpen={onOpen} />
    </ul>,
  )
  return { onToggle, onOpen }
}

describe('TaskItem', () => {
  it('shows the due label, priority and project', () => {
    renderItem(base)
    expect(screen.getByText('Today')).toHaveClass('due--today')
    expect(screen.getByText('High')).toBeInTheDocument()
    expect(screen.getByText('College')).toBeInTheDocument()
  })

  it('ticks the task off with the checkbox', async () => {
    const { onToggle } = renderItem(base)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Mark "Submit report" as done' }))
    expect(onToggle).toHaveBeenCalledWith(base)
  })

  it('opens the task when the row is tapped', async () => {
    const { onOpen } = renderItem(base)
    await userEvent.click(screen.getByRole('button', { name: /Submit report/ }))
    expect(onOpen).toHaveBeenCalledWith(base)
  })

  it('shows finished tasks as done', () => {
    renderItem({ ...base, status: 'done' })
    expect(screen.getByRole('checkbox')).toBeChecked()
    expect(screen.getByRole('listitem')).toHaveClass('task--done')
  })
})
