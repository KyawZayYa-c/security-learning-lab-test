export default function StatCard({ label, value, hint, tone = 'brand' }) {
  return (
    <div className="stat-card" data-tone={tone}>
      <p className="stat-label">{label}</p>
      <p className="stat-value">{value}</p>
      {hint ? <p className="stat-hint">{hint}</p> : null}
    </div>
  );
}
