import { Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'

/**
 * List of projects. Selecting one filters the tasks; projects can be added,
 * renamed and deleted (their tasks are kept).
 */
export default function ProjectManager({ projects, counts, selectedId, onSelect, onCreate, onRename, onDelete }) {
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [error, setError] = useState(null)

  async function run(action) {
    setError(null)
    try {
      await action()
      return true
    } catch (err) {
      setError(err.message)
      return false
    }
  }

  async function handleCreate(event) {
    event.preventDefault()
    if (!newName.trim()) return
    if (await run(() => onCreate(newName.trim()))) setNewName('')
  }

  async function handleRename(event, project) {
    event.preventDefault()
    if (!editName.trim()) return
    if (await run(() => onRename(project, editName.trim()))) setEditingId(null)
  }

  async function handleDelete(project) {
    if (confirmDeleteId !== project.id) {
      setConfirmDeleteId(project.id)
      return
    }
    if (await run(() => onDelete(project))) setConfirmDeleteId(null)
  }

  return (
    <div className="projects">
      {error && <div className="form-error" role="alert">{error}</div>}

      <ul className="project-list">
        <li>
          <button
            type="button"
            className="project-row__select"
            aria-current={selectedId === '' ? 'true' : undefined}
            onClick={() => onSelect('')}
          >
            <span>All tasks</span>
            <span className="project-row__count">{counts.all ?? 0}</span>
          </button>
        </li>
        {projects.map((project) => (
          <li key={project.id} className="project-row">
            {editingId === project.id ? (
              <form className="project-row__edit" onSubmit={(e) => handleRename(e, project)}>
                <input
                  className="form-control form-control-sm"
                  aria-label="Project name"
                  maxLength={100}
                  autoFocus
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
                <button type="submit" className="icon-button" aria-label="Save name">
                  <Check size={18} aria-hidden="true" />
                </button>
                <button type="button" className="icon-button" aria-label="Cancel" onClick={() => setEditingId(null)}>
                  <X size={18} aria-hidden="true" />
                </button>
              </form>
            ) : (
              <>
                <button
                  type="button"
                  className="project-row__select"
                  aria-current={selectedId === String(project.id) ? 'true' : undefined}
                  onClick={() => onSelect(String(project.id))}
                >
                  <span className="project-row__name">{project.name}</span>
                  <span className="project-row__count">{counts[project.id] ?? 0}</span>
                </button>
                <button
                  type="button"
                  className="icon-button icon-button--quiet"
                  aria-label={`Rename ${project.name}`}
                  onClick={() => {
                    setEditingId(project.id)
                    setEditName(project.name)
                    setConfirmDeleteId(null)
                  }}
                >
                  <Pencil size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={`icon-button icon-button--quiet${confirmDeleteId === project.id ? ' icon-button--danger' : ''}`}
                  aria-label={confirmDeleteId === project.id ? `Confirm deleting ${project.name}` : `Delete ${project.name}`}
                  title={confirmDeleteId === project.id ? 'Tap again to delete (tasks are kept)' : 'Delete project'}
                  onClick={() => handleDelete(project)}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </>
            )}
          </li>
        ))}
      </ul>

      {confirmDeleteId !== null && (
        <p className="hint">Tap the bin again to delete. Its tasks are kept without a project.</p>
      )}

      <form className="project-add" onSubmit={handleCreate}>
        <input
          className="form-control form-control-sm"
          placeholder="New project"
          aria-label="New project name"
          maxLength={100}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
        <button className="icon-button icon-button--filled" type="submit" aria-label="Add project">
          <Plus size={18} aria-hidden="true" />
        </button>
      </form>
    </div>
  )
}
