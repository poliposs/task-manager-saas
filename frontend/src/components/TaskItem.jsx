import { Flag, Folder } from 'lucide-react'
import { describeDue } from '../utils/dates'

export default function TaskItem({ task, project, today, onToggle, onOpen }) {
  const due = describeDue(task, today)
  const done = task.status === 'done'

  return (
    <li className={`task${done ? ' task--done' : ''}`}>
      <label className="task__check-wrap">
        <input
          type="checkbox"
          className="task__check"
          checked={done}
          onChange={() => onToggle(task)}
          aria-label={done ? `Mark "${task.title}" as not done` : `Mark "${task.title}" as done`}
        />
      </label>
      <button type="button" className="task__body" onClick={() => onOpen(task)}>
        <span className="task__title">
          <span className="strike">{task.title}</span>
        </span>
        <span className="task__meta">
          {due.label && <span className={`due due--${due.tone}`}>{due.label}</span>}
          {task.status === 'in_progress' && <span className="pill">In progress</span>}
          {task.priority === 'high' && (
            <span className="meta-item meta-item--high">
              <Flag size={13} aria-hidden="true" /> High
            </span>
          )}
          {project && (
            <span className="meta-item">
              <Folder size={13} aria-hidden="true" /> {project.name}
            </span>
          )}
        </span>
      </button>
    </li>
  )
}
