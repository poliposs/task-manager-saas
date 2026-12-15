// One number tile on the dashboard
export default function StatCard({ label, value, variant = 'primary', hint }) {
  return (
    <div className="card shadow-sm h-100">
      <div className="card-body">
        <div className="text-muted small text-uppercase">{label}</div>
        <div className={`display-6 fw-bold text-${variant}`}>{value}</div>
        {hint && <div className="small text-muted">{hint}</div>}
      </div>
    </div>
  )
}