import { FolderCog, Plus } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../api/client'
import FilterBar from '../components/FilterBar'
import ProjectManager from '../components/ProjectManager'
import Sheet from '../components/Sheet'
import TaskForm from '../components/TaskForm'
import TaskList from '../components/TaskList'
import { useToast } from '../context/ToastContext'
import { formatLongDate, toISODate } from '../utils/dates'
import { countQuickFilters, matchesQuickFilter, matchesSearch, openTasksFirst, QUICK_FILTERS } from '../utils/tasks'

const SORT_KEY = 'taskmanager_sort'
const EMPTY_MESSAGES = {
  today: 'Nothing is due today.',
  upcoming: 'Nothing is due in the next 7 days.',
  overdue: 'No overdue tasks.',
  done: 'No finished tasks yet. Tick a task when you complete it.',
}

export default function TasksPage() {
  const showToast = useToast()
  const [params, setParams] = useSearchParams()
  const [tasks, setTasks] = useState([])
  const [projects, setProjects] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState(() => localStorage.getItem(SORT_KEY) || 'due_date')
  const [editing, setEditing] = useState(null) // null | 'new' | task
  const [projectsOpen, setProjectsOpen] = useState(false)

  // Filter and project live in the URL, so dashboard links and the back button work
  const filter = QUICK_FILTERS.some((f) => f.id === params.get('filter')) ? params.get('filter') : 'all'
  const projectId = params.get('project') ?? ''
  const today = toISODate()

  const updateParams = useCallback(
    (changes) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
          return next
        },
        { replace: true },
      )
    },
    [setParams],
  )

  const loadTasks = useCallback(
    (signal) =>
      api
        .listTasks({ sort }, { signal })
        .then((data) => {
          setTasks(data)
          setError(null)
        })
        .catch((err) => {
          if (err.name !== 'AbortError') setError(err.message)
        })
        .finally(() => setLoaded(true)),
    [sort],
  )

  const loadProjects = useCallback(
    (signal) =>
      api
        .listProjects({ signal })
        .then(setProjects)
        .catch((err) => {
          if (err.name !== 'AbortError') setError(err.message)
        }),
    [],
  )

  useEffect(() => {
    const controller = new AbortController()
    loadTasks(controller.signal)
    return () => controller.abort()
  }, [loadTasks])

  useEffect(() => {
    const controller = new AbortController()
    loadProjects(controller.signal)
    return () => controller.abort()
  }, [loadProjects])

  // The "New task" home-screen shortcut (and the dashboard) open /tasks?new=1
  const sheetTask = editing ?? (params.get('new') === '1' ? 'new' : null)

  function closeSheet() {
    setEditing(null)
    if (params.get('new')) updateParams({ new: null })
  }

  const projectsById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects])

  const inProject = useMemo(
    () => (projectId ? tasks.filter((t) => String(t.project_id) === projectId) : tasks),
    [tasks, projectId],
  )
  const searched = useMemo(() => inProject.filter((t) => matchesSearch(t, search)), [inProject, search])
  const counts = useMemo(() => countQuickFilters(searched, today), [searched, today])
  const visible = useMemo(
    () => openTasksFirst(searched.filter((t) => matchesQuickFilter(t, filter, today))),
    [searched, filter, today],
  )
  const projectCounts = useMemo(() => {
    const open = tasks.filter((t) => t.status !== 'done')
    const result = { all: open.length }
    open.forEach((t) => {
      if (t.project_id) result[t.project_id] = (result[t.project_id] ?? 0) + 1
    })
    return result
  }, [tasks])

  async function saveTask(payload) {
    if (sheetTask === 'new') {
      await api.createTask(payload)
      showToast('Task added')
    } else {
      await api.updateTask(sheetTask.id, payload)
      showToast('Changes saved')
    }
    closeSheet()
    await loadTasks()
  }

  async function deleteTask(task) {
    await api.deleteTask(task.id)
    closeSheet()
    showToast('Task deleted')
    await loadTasks()
  }

  async function toggleTask(task) {
    const status = task.status === 'done' ? 'todo' : 'done'
    // Update the screen straight away; undo it if the server says no
    setTasks((current) => current.map((t) => (t.id === task.id ? { ...t, status } : t)))
    try {
      const saved = await api.updateTask(task.id, { status })
      setTasks((current) => current.map((t) => (t.id === saved.id ? saved : t)))
    } catch (err) {
      setTasks((current) => current.map((t) => (t.id === task.id ? task : t)))
      showToast(err.message, { tone: 'error' })
    }
  }

  function changeSort(next) {
    setSort(next)
    localStorage.setItem(SORT_KEY, next)
  }

  const projectActions = {
    onCreate: async (name) => {
      await api.createProject(name)
      await loadProjects()
      showToast('Project added')
    },
    onRename: async (project, name) => {
      await api.renameProject(project.id, name)
      await loadProjects()
    },
    onDelete: async (project) => {
      await api.deleteProject(project.id)
      if (String(project.id) === projectId) updateParams({ project: null })
      await Promise.all([loadProjects(), loadTasks()])
      showToast('Project deleted')
    },
  }

  const selectedProject = projectsById.get(Number(projectId))
  const noTasksAtAll = loaded && tasks.length === 0

  let emptyMessage = null
  if (loaded && visible.length === 0 && !noTasksAtAll) {
    if (search.trim()) emptyMessage = `No tasks match "${search.trim()}".`
    else if (filter !== 'all') emptyMessage = EMPTY_MESSAGES[filter]
    else emptyMessage = selectedProject ? `No tasks in ${selectedProject.name} yet.` : null
  }

  return (
    <div className="tasks-layout">
      <aside className="tasks-layout__side" aria-label="Projects">
        <h2 className="side-heading">Projects</h2>
        <ProjectManager
          projects={projects}
          counts={projectCounts}
          selectedId={projectId}
          onSelect={(id) => updateParams({ project: id })}
          {...projectActions}
        />
      </aside>

      <section className="tasks-layout__main">
        <header className="page-header">
          <div>
            <h1 className="page-title">{selectedProject ? selectedProject.name : 'Tasks'}</h1>
            <p className="page-subtitle">{formatLongDate()}</p>
          </div>
          <div className="page-header__actions">
            <button
              type="button"
              className="icon-button d-lg-none"
              aria-label="Manage projects"
              onClick={() => setProjectsOpen(true)}
            >
              <FolderCog size={22} aria-hidden="true" />
            </button>
            <button type="button" className="btn btn-primary d-none d-lg-inline-flex" onClick={() => setEditing('new')}>
              <Plus size={18} aria-hidden="true" /> New task
            </button>
          </div>
        </header>

        <FilterBar
          search={search}
          onSearch={setSearch}
          filter={filter}
          onFilter={(id) => updateParams({ filter: id === 'all' ? null : id })}
          counts={counts}
          sort={sort}
          onSort={changeSort}
          projects={projects}
          projectId={projectId}
          onProject={(id) => updateParams({ project: id })}
        />

        {error && (
          <div className="form-error" role="alert">
            {error}{' '}
            <button type="button" className="btn btn-link btn-sm p-0 align-baseline" onClick={() => loadTasks()}>
              Try again
            </button>
          </div>
        )}

        {!loaded && (
          <div className="page-loading">
            <div className="spinner-border" role="status">
              <span className="visually-hidden">Loading tasks</span>
            </div>
          </div>
        )}

        {noTasksAtAll && (
          <div className="empty">
            <p className="empty__title">No tasks yet</p>
            <p className="muted">Add the first thing you need to get done.</p>
            <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
              <Plus size={18} aria-hidden="true" /> Add a task
            </button>
          </div>
        )}

        {emptyMessage && <p className="empty empty--inline">{emptyMessage}</p>}

        {visible.length > 0 && (
          <TaskList
            tasks={visible}
            projectsById={projectsById}
            today={today}
            onToggle={toggleTask}
            onOpen={setEditing}
            splitDone={filter === 'all'}
          />
        )}
      </section>

      <button type="button" className="fab d-lg-none" aria-label="New task" onClick={() => setEditing('new')}>
        <Plus size={28} aria-hidden="true" />
      </button>

      <Sheet open={sheetTask !== null} title={sheetTask === 'new' ? 'New task' : 'Edit task'} onClose={closeSheet}>
        {sheetTask !== null && (
          <TaskForm
            key={sheetTask === 'new' ? 'new' : sheetTask.id}
            task={sheetTask === 'new' ? null : sheetTask}
            projects={projects}
            defaults={projectId ? { project_id: projectId } : undefined}
            onSave={saveTask}
            onDelete={deleteTask}
          />
        )}
      </Sheet>

      <Sheet open={projectsOpen} title="Projects" onClose={() => setProjectsOpen(false)}>
        <ProjectManager
          projects={projects}
          counts={projectCounts}
          selectedId={projectId}
          onSelect={(id) => {
            updateParams({ project: id })
            setProjectsOpen(false)
          }}
          {...projectActions}
        />
      </Sheet>
    </div>
  )
}
