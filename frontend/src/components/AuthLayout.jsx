import BrandMark from './BrandMark'

// Shared frame for the log in and register pages
export default function AuthLayout({ title, children, footer }) {
  return (
    <main className="auth">
      <div className="auth__brand">
        <BrandMark size={56} />
        <p className="auth__name">Task Manager</p>
        <p className="auth__tagline">Plan your coursework, work and everything else in one list.</p>
        <div className="auth__preview" aria-hidden="true">
          <ul className="preview-list">
            <li>
              <input type="checkbox" className="task__check" tabIndex={-1} readOnly />
              <span className="preview-list__title">Submit CA report</span>
              <span className="due due--today">Today</span>
            </li>
            <li>
              <input type="checkbox" className="task__check" tabIndex={-1} readOnly />
              <span className="preview-list__title">Book a study room</span>
              <span className="due due--soon">Tomorrow</span>
            </li>
            <li className="task--done">
              <input type="checkbox" className="task__check" tabIndex={-1} readOnly checked />
              <span className="preview-list__title task__title">
                <span className="strike">Renew Leap card</span>
              </span>
              <span className="due due--done">Done</span>
            </li>
          </ul>
        </div>
      </div>
      <section className="auth__panel" aria-labelledby="auth-title">
        <h1 id="auth-title" className="auth__title">{title}</h1>
        {children}
        <p className="auth__footer">{footer}</p>
      </section>
    </main>
  )
}
