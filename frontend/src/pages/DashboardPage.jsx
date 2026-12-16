import { useEffect, useState } from 'react'
import { api } from '../api/client'
import StatCard from '../components/StatCard'
import WeeklyChart from '../components/WeeklyChart'

const percent = (rate) => `${Math.round(rate * 100)}%`

// Shows the output of the backend's analytics library
export default function DashboardPage() {
  const [weeks, setWeeks] = useState(8)
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    api
      .analyticsSummary(weeks)
      .then(setSummary)
      .catch((err) => setError(err.message))
  }, [weeks])

  if (error) return <div className="alert alert-danger">{error}</div>
  if (!summary) {
    return <div className="text-center py-5"><div className="spinner-border text-primary" /></div>
  }

  return (
    <>
      <div className="d-flex align-items-center mb-4">
        <h1 className="h3 mb-0 me-auto">My Dashboard</h1>
        <select className="form-select form-select-sm w-auto" value={weeks}
          onChange={(e) => setWeeks(Number(e.target.value))}>
          <option value={4}>Last 4 weeks</option>
          <option value={8}>Last 8 weeks</option>
          <option value={12}>Last 12 weeks</option>
        </select>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <StatCard label="Total tasks" value={summary.total_tasks} />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Completed" value={summary.completed_tasks} variant="success" />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Overdue" value={summary.overdue_tasks}
            variant={summary.overdue_tasks ? 'danger' : 'secondary'} />
        </div>
        <div className="col-6 col-lg-3">
          <StatCard label="Completion rate" value={percent(summary.completion_rate)} variant="info"
            hint={`${summary.status_counts.todo} to do · ${summary.status_counts.in_progress} in progress`} />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <h2 className="h5 mb-3">Tasks completed per week</h2>
              <WeeklyChart weeks={summary.completed_per_week} />
            </div>
          </div>
        </div>

        <div className="col-lg-5">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <h2 className="h5 mb-3">Completion rate by project</h2>
              {summary.projects.length === 0 ? (
                <p className="text-muted mb-0">Create a project to see its progress here.</p>
              ) : (
                summary.projects.map((project) => (
                  <div key={project.project_id ?? 'none'} className="mb-3">
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="fw-semibold">{project.project_name}</span>
                      <span className="text-muted">
                        {project.completed}/{project.total} · {percent(project.completion_rate)}
                      </span>
                    </div>
                    <div className="progress" style={{ height: 10 }}>
                      <div className="progress-bar bg-success"
                        style={{ width: percent(project.completion_rate) }} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}