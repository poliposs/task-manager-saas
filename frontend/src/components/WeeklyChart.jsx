import { toISODate } from '../utils/dates'

function weekLabel(isoDate) {
  const date = new Date(`${isoDate}T00:00:00`)
  return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

// Bar chart of tasks completed per week; the current week is drawn in full ink
export default function WeeklyChart({ weeks }) {
  const max = Math.max(1, ...weeks.map((w) => w.completed))
  const today = toISODate()
  const total = weeks.reduce((sum, w) => sum + w.completed, 0)

  return (
    <figure className="week-chart">
      <div className="week-chart__bars" aria-hidden="true">
        {weeks.map((week, index) => {
          const current = index === weeks.length - 1 && week.week_start <= today
          return (
            <div key={week.week_start} className={`week-chart__col${current ? ' week-chart__col--current' : ''}`}>
              <span className="week-chart__value">{week.completed || ''}</span>
              <div className="week-chart__track">
                <div className="week-chart__bar" style={{ height: `${(week.completed / max) * 100}%` }} />
              </div>
              {/* On narrow screens only every second week is labelled, counting back from this week */}
              <span className={`week-chart__label${(weeks.length - 1 - index) % 2 ? ' week-chart__label--minor' : ''}`}>
                {current ? 'This week' : weekLabel(week.week_start)}
              </span>
            </div>
          )
        })}
      </div>
      <figcaption className="visually-hidden">
        {`${total} tasks completed over the last ${weeks.length} weeks. ` +
          weeks.map((w) => `Week of ${weekLabel(w.week_start)}: ${w.completed}`).join(', ')}
      </figcaption>
    </figure>
  )
}
