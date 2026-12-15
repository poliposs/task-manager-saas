import { useState } from 'react'

const EMPTY = {
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  due_date: '',
  project_id: '',
}

// Turn a task from the API into form values (null -> '')
function toFormValues(task) {
  if (!task) return EMPTY
  return {
    title: task.title,
    description: task.description ?? '',
    status: task.status,
    priority: task.priority,
    due_date: task.due_date ?? '',
    project_id: task.project_id ?? '',
  }
}

// Create or edit a task. Give it a different `key` to reset it.
export default function TaskForm({ task, projects, onSave, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(task))
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const isEdit = Boolean(task)

  function update(field) {
    return (event) => setValues({ ...values, [field]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (!values.title.trim()) return setError('Title is required.')

    // Form values are strings; the API wants null for "empty"
    const payload = {
      title: values.title.trim(),
      description: values.description.trim() || null,
      status: values.status,
      priority: values.priority,
      due_date: values.due_date || null,
      project_id: values.project_id ? Number(values.project_id) : null,
    }

    setError(null)
    setSaving(true)
    try {
      await onSave(payload)
      if (!isEdit) setValues(EMPTY)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="card shadow-sm mb-4">
      <div className="card-body">
        <h2 className="h5 mb-3">{isEdit ? 'Edit task' : 'New task'}</h2>
        {error && <div className="alert alert-danger py-2">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="row g-2">
            <div className="col-md-8">
              <input className="form-control" placeholder="What needs doing?" maxLength={200}
                value={values.title} onChange={update('title')} required />
            </div>
            <div className="col-md-4">
              <input type="date" className="form-control" title="Due date"
                value={values.due_date} onChange={update('due_date')} />
            </div>
            <div className="col-12">
              <textarea className="form-control" rows={2} placeholder="Description (optional)"
                maxLength={2000} value={values.description} onChange={update('description')} />
            </div>
            <div className="col-md-4">
              <select className="form-select" value={values.status} onChange={update('status')}>
                <option value="todo">To do</option>
                <option value="in_progress">In progress</option>
                <option value="done">Done</option>
              </select>
            </div>
            <div className="col-md-4">
              <select className="form-select" value={values.priority} onChange={update('priority')}>
                <option value="low">Low priority</option>
                <option value="medium">Medium priority</option>
                <option value="high">High priority</option>
              </select>
            </div>
            <div className="col-md-4">
              <select className="form-select" value={values.project_id} onChange={update('project_id')}>
                <option value="">No project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-3 d-flex gap-2">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add task'}
            </button>
            {isEdit && (
              <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}