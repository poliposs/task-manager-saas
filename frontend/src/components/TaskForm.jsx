import { useState } from 'react'
import { addDays, toISODate } from '../utils/dates'
import { toFormValues, toPayload } from '../utils/taskForm'

const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
]

const STATUSES = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
]

function Segmented({ name, label, options, value, onChange }) {
  return (
    <fieldset className="field">
      <legend className="field__label">{label}</legend>
      <div className="segmented">
        {options.map((option) => (
          <label key={option.value} className="segmented__option">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/** Create or edit a task. Give it a different `key` to reset it. */
export default function TaskForm({ task, projects, defaults, onSave, onDelete }) {
  const [values, setValues] = useState(() => toFormValues(task, defaults))
  const [error, setError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const isEdit = Boolean(task)
  const today = toISODate()

  const quickDates = [
    { label: 'Today', value: today },
    { label: 'Tomorrow', value: addDays(today, 1) },
    { label: 'Next week', value: addDays(today, 7) },
    { label: 'No date', value: '' },
  ]

  const set = (field) => (value) => setValues((current) => ({ ...current, [field]: value }))

  async function handleSubmit(event) {
    event.preventDefault()
    if (!values.title.trim()) {
      setError('Give the task a title.')
      return
    }
    setError(null)
    setSaving(true)
    try {
      await onSave(toPayload(values))
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!confirmingDelete) {
      setConfirmingDelete(true)
      return
    }
    setSaving(true)
    try {
      await onDelete(task)
    } catch (err) {
      setError(err.message)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      {error && (
        <div className="form-error" role="alert">
          {error}
        </div>
      )}

      <div className="field">
        <label className="field__label" htmlFor="task-title">Title</label>
        <input
          id="task-title"
          className="form-control"
          placeholder="What needs doing?"
          maxLength={200}
          value={values.title}
          onChange={(e) => set('title')(e.target.value)}
          enterKeyHint="done"
          data-autofocus={isEdit ? undefined : true}
        />
      </div>

      <fieldset className="field">
        <legend className="field__label">Due</legend>
        <div className="chip-row chip-row--wrap">
          {quickDates.map((option) => (
            <button
              key={option.label}
              type="button"
              className="chip"
              aria-pressed={values.due_date === option.value}
              onClick={() => set('due_date')(option.value)}
            >
              {option.label}
            </button>
          ))}
          <input
            type="date"
            className="form-control date-input"
            aria-label="Due date"
            value={values.due_date}
            onChange={(e) => set('due_date')(e.target.value)}
          />
        </div>
      </fieldset>

      <Segmented name="priority" label="Priority" options={PRIORITIES} value={values.priority} onChange={set('priority')} />

      {isEdit && (
        <Segmented name="status" label="Status" options={STATUSES} value={values.status} onChange={set('status')} />
      )}

      <div className="field">
        <label className="field__label" htmlFor="task-project">Project</label>
        <select
          id="task-project"
          className="form-select"
          value={values.project_id}
          onChange={(e) => set('project_id')(e.target.value)}
        >
          <option value="">No project</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="field__label" htmlFor="task-notes">Notes</label>
        <textarea
          id="task-notes"
          className="form-control"
          rows={3}
          placeholder="Optional"
          maxLength={2000}
          value={values.description}
          onChange={(e) => set('description')(e.target.value)}
        />
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary btn-lg" disabled={saving}>
          {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add task'}
        </button>
        {isEdit && (
          <button type="button" className="btn btn-link link-danger" disabled={saving} onClick={handleDelete}>
            {confirmingDelete ? 'Tap again to delete' : 'Delete task'}
          </button>
        )}
      </div>
    </form>
  )
}
