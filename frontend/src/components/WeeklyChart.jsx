// Simple bar chart of tasks completed per week, built with plain CSS
function formatWeek(isoDate) {
  const date = new Date(`${isoDate}T00:00:00`)
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

export default function WeeklyChart({ weeks }) {
  const max = Math.max(1, ...weeks.map((w) => w.completed))

  return (
    <div className="weekly-chart" role="img" aria-label="Tasks completed per week">
      {weeks.map((week) => (
        <div key={week.week_start} className="weekly-chart__col">
          <div className="weekly-chart__value small fw-semibold">{week.completed}</div>
          <div className="weekly-chart__track">
            <div
              className="weekly-chart__bar bg-primary"
              style={{ height: `${(week.completed / max) * 100}%` }}
              title={`${week.completed} completed in week of ${formatWeek(week.week_start)}`}
            />
          </div>
          <div className="weekly-chart__label small text-muted">{formatWeek(week.week_start)}</div>
        </div>
      ))}
    </div>
  )
}