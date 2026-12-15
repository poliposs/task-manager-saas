import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client'
import ProjectManager from '../components/ProjectManager'
import TaskForm from '../components/TaskForm'
import TaskList from '../components/TaskList'

export default function TasksPage() {
  const [tasks, setTasks] = useState([])
  const [projects, setProjects] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [projectFilter, setProjectFilter] = useState('')
  const [editingTask, setEditingTask] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadTasks = useCallback(
    () =>
      api
        .listTasks({ status: statusFilter, project_id: projectFilter })
        .then(setTasks)
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false)),
    [statusFilter, projectFilter],
  )

  const loadProjects = useCallback(
    () => api.listProjects().then(setProjects).catch((err) => setError(err.message)),
    [],
  )

  // Reload tasks whenever a filter changes
  useEffect(() => {
    loadTasks()
  }, [loadTasks])

  useEffect(() => {
    loadProjects()
  }, [loadProjects])

  async function saveTask(payload) {
    if (editingTask) {
      await api.updateTask(editingTask.id, payload)
      setEditingTask(null)
    } else {
      await api.createTask(payload)
    }
    await loadTasks()
  }

  async function changeStatus(task, status) {
    try {
      await api.updateTask(task.id, { status })
      await loadTasks()
    } catch (err) {
      setError(err.message)
    }
  }

  async function deleteTask(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return
    try {
      await api.deleteTask(task.id)
      if (editingTask?.id === task.id) setEditingTask(null)
      await loadTasks()
    } catch (err) {
      setError(err.message)
    }
  }

  async function deleteProject(project) {
    if (!window.confirm(`Delete project "${project.name}"? Its tasks will be kept.`)) return
    await api.deleteProject(project.id)
    if (String(project.id) === projectFilter) setProjectFilter('')
    await Promise.all([loadProjects(), loadTasks()])
  }

  return (
    <div className="row g-4">
      <div className="col-lg-3">
        <ProjectManager
          projects={projects}
          onCreate={async (name) => { await api.createProject(name); await loadProjects() }}
          onRename={async (project, name) => { await api.renameProject(project.id, name); await loadProjects() }}
          onDelete={deleteProject}
        />
      </div>

      <div className="col-lg-9">
        {error && (
          <div className="alert alert-danger alert-dismissible">
            {error}
            <button type="button" className="btn-close" onClick={() => setError(null)} />
          </div>
        )}

        <TaskForm
          key={editingTask?.id ?? 'new'}
          task={editingTask}
          projects={projects}
          onSave={saveTask}
          onCancel={() => setEditingTask(null)}
        />

        <div className="card shadow-sm">
          <div className="card-body">
            <div className="d-flex flex-wrap gap-2 align-items-center mb-3">
              <h2 className="h5 mb-0 me-auto">My tasks</h2>
              <select className="form-select form-select-sm w-auto" value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All statuses</option>
                <option value="todo">To do</option>
                <option value="in_progress">In progress</option>
                <option value="done">Done</option>
              </select>
              <select className="form-select form-select-sm w-auto" value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}>
                <option value="">All projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {loading ? (
              <div className="text-center py-4"><div className="spinner-border text-primary" /></div>
            ) : (
              <TaskList
                tasks={tasks}
                projects={projects}
                onStatusChange={changeStatus}
                onEdit={(task) => { setEditingTask(task); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                onDelete={deleteTask}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}