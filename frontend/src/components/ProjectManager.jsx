import { useState } from 'react'

export default function ProjectManager({ projects, onCreate, onRename, onDelete }) {
  const [newName, setNewName] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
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

  return (
    <div className="card shadow-sm mb-4">
      <div className="card-body">
        <h2 className="h5 mb-3">Projects</h2>
        {error && <div className="alert alert-danger py-2 small">{error}</div>}

        <form className="input-group input-group-sm mb-3" onSubmit={handleCreate}>
          <input className="form-control" placeholder="New project" maxLength={100}
            value={newName} onChange={(e) => setNewName(e.target.value)} />
          <button className="btn btn-primary" type="submit">Add</button>
        </form>

        {projects.length === 0 && <p className="text-muted small mb-0">No projects yet.</p>}

        <ul className="list-group list-group-flush">
          {projects.map((project) => (
            <li key={project.id} className="list-group-item px-0">
              {editingId === project.id ? (
                <form className="input-group input-group-sm" onSubmit={(e) => handleRename(e, project)}>
                  <input className="form-control" maxLength={100} autoFocus
                    value={editName} onChange={(e) => setEditName(e.target.value)} />
                  <button className="btn btn-success" type="submit">Save</button>
                  <button className="btn btn-outline-secondary" type="button"
                    onClick={() => setEditingId(null)}>✕</button>
                </form>
              ) : (
                <div className="d-flex align-items-center">
                  <span className="me-auto">{project.name}</span>
                  <button className="btn btn-link btn-sm p-0 me-2"
                    onClick={() => { setEditingId(project.id); setEditName(project.name) }}>
                    Rename
                  </button>
                  <button className="btn btn-link btn-sm p-0 text-danger"
                    onClick={() => run(() => onDelete(project))}>
                    Delete
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}