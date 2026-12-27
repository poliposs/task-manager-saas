import { ChevronRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client'
import WeeklyChart from '../components/WeeklyChart'
import { localTimeZone } from '../utils/dates'

const percent = (rate) => `${Math.round(rate * 100)}%`

// Shows the output of the backend's analytics library
export default function DashboardPage() {
  const [weeks, setWeeks] = useState(8)
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    api
      .analyticsSummary({ weeks, tz: localTimeZone() }, { signal: controller.signal })
      .then((data) => {
        setSummary(data)
        setError(null)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err.message)
      })
    return () => controller.abort()
  }, [weeks])

  const header = (
    <header className="page-header">
      <div>
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">How your tasks are going</p>
      </div>
      <select
        className="form-select form-select-sm w-auto"
        aria-label="Time period"
        value={weeks}
        onChange={(e) => setWeeks(Number(e.target.value))}
      >
        <option value={4}>Last 4 weeks</option>
        <option value={8}>Last 8 weeks</option>
        <option value={12}>Last 12 weeks</option>
      </select>
    </header>
  )

  if (error && !summary) {
    return (
      <div className="page">
        {header}
        <div className="form-error" role="alert">{error}</div>
      </div>
    )
  }
  if (!summary) {
    return (
      <div className="page">
        {header}
        <div className="page-loading">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading dashboard</span>
          </div>
        </div>
      </div>
    )
  }

  const { status_counts: counts, total_tasks: total } = summary
  const segments = [
    { key: 'done', label: 'Done', value: counts.done },
    { key: 'in_progress', label: 'In progress', value: counts.in_progress },
    { key: 'todo', label: 'To do', value: counts.todo },
  ]
  const attention = [
    { key: 'overdue', label: 'Overdue', value: summary.overdue_tasks, to: '/tasks?filter=overdue' },
    { key: 'today', label: 'Due today', value: summary.due_today, to: '/tasks?filter=today' },
    { key: 'upcoming', label: 'Due in the next 7 days', value: summary.due_this_week, to: '/tasks?filter=upcoming' },
  ]

  return (
    <div className="page dashboard">
      {header}

      <section className="dash-section dash-progress" aria-labelledby="progress-heading">
        <h2 id="progress-heading" className="dash-lead">
          {total === 0
            ? 'No tasks yet'
            : `${summary.completed_tasks} of ${total} ${total === 1 ? 'task' : 'tasks'} done`}
        </h2>
        {total > 0 && (
          <>
            <div className="status-bar" role="img" aria-label={segments.map((s) => `${s.label}: ${s.value}`).join(', ')}>
              {segments.map((s) =>
                s.value > 0 ? (
                  <span key={s.key} className={`status-bar__part status-bar__part--${s.key}`} style={{ flexGrow: s.value }} />
                ) : null,
              )}
            </div>
            <ul className="status-legend">
              {segments.map((s) => (
                <li key={s.key}>
                  <span className={`swatch swatch--${s.key}`} aria-hidden="true" />
                  {s.label} <strong>{s.value}</strong>
                </li>
              ))}
            </ul>
          </>
        )}
        {total === 0 && (
          <p className="muted">
            Your progress appears here once you <Link to="/tasks?new=1">add a task</Link>.
          </p>
        )}
      </section>

      <section className="dash-section" aria-labelledby="attention-heading">
        <h2 id="attention-heading" className="dash-heading">Coming up</h2>
        <ul className="attention-list">
          {attention.map((item) => (
            <li key={item.key}>
              <Link to={item.to} className={`attention attention--${item.key}${item.value ? '' : ' attention--none'}`}>
                <span className="attention__value">{item.value}</span>
                <span className="attention__label">{item.label}</span>
                <ChevronRight size={18} aria-hidden="true" className="attention__chevron" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className="dash-columns">
        <section className="dash-section" aria-labelledby="weekly-heading">
          <h2 id="weekly-heading" className="dash-heading">Finished each week</h2>
          <WeeklyChart weeks={summary.completed_per_week} />
        </section>

        <section className="dash-section" aria-labelledby="projects-heading">
          <h2 id="projects-heading" className="dash-heading">Projects</h2>
          {summary.projects.length === 0 ? (
            <p className="muted mb-0">Group tasks into projects to compare their progress here.</p>
          ) : (
            <ul className="project-progress">
              {summary.projects.map((project) => (
                <li key={project.project_id ?? 'none'}>
                  <div className="project-progress__row">
                    <span className="project-progress__name">{project.project_name}</span>
                    <span className="project-progress__numbers">
                      {project.completed}/{project.total} <span className="muted">({percent(project.completion_rate)})</span>
                    </span>
                  </div>
                  <div className="meter" aria-hidden="true">
                    <span className="meter__fill" style={{ width: percent(project.completion_rate) }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
