const STATUS_LABELS = { todo: 'To do', in_progress: 'In progress', done: 'Done' }
const PRIORITY_BADGES = { low: 'text-bg-secondary', medium: 'text-bg-info', high: 'text-bg-danger' }

function isOverdue(task) {
  if (!task.due_date || task.status === 'done') return false
  const today = new Date().toISOString().slice(0, 10) // "YYYY-MM-DD"
  return task.due_date < today
}

export default function TaskList({ tasks, projects, onStatusChange, onEdit, onDelete }) {
  const projectName = (id) => projects.find((p) => p.id === id)?.name ?? '—'

  if (tasks.length === 0) {
    return <p className="text-muted text-center py-4 mb-0">No tasks here yet.</p>
  }

  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0">
        <thead className="table-light">
          <tr>
            <th>Task</th>
            <th>Project</th>
            <th>Priority</th>
            <th>Due</th>
            <th style={{ width: 160 }}>Status</th>
            <th className="text-end">Actions</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => (
            <tr key={task.id} className={task.status === 'done' ? 'task-done' : ''}>
              <td>
                <div className="fw-semibold task-title">{task.title}</div>
                {task.description && <div className="small text-muted">{task.description}</div>}
              </td>
              <td className="small">{projectName(task.project_id)}</td>
              <td>
                <span className={`badge ${PRIORITY_BADGES[task.priority]}`}>{task.priority}</span>
              </td>
              <td className="small">
                {task.due_date ?? '—'}
                {isOverdue(task) && <span className="badge text-bg-warning ms-1">Overdue</span>}
              </td>
              <td>
                <select className="form-select form-select-sm" value={task.status}
                  onChange={(e) => onStatusChange(task, e.target.value)}>
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </td>
              <td className="text-end text-nowrap">
                <button className="btn btn-sm btn-outline-primary me-1" onClick={() => onEdit(task)}>
                  Edit
                </button>
                <button className="btn btn-sm btn-outline-danger" onClick={() => onDelete(task)}>
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}