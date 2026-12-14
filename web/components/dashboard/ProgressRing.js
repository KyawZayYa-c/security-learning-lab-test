export default function ProgressRing({ percent, completed, total, available }) {
  const value = typeof percent === 'number' ? Math.max(0, Math.min(100, percent)) : 0;
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dash = (value / 100) * circumference;

  return (
    <div
      className={`progress-ring ${available ? '' : 'is-empty'}`.trim()}
      role="img"
      aria-label={
        available
          ? `${value}% of labs completed (${completed} of ${total})`
          : 'Progress unavailable because the database is not connected'
      }
    >
      <svg viewBox="0 0 128 128" aria-hidden="true">
        <defs>
          <linearGradient id="ring-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5eead4" />
            <stop offset="100%" stopColor="#60a5fa" />
          </linearGradient>
        </defs>
        <circle className="ring-track" cx="64" cy="64" r={radius} />
        {available ? (
          <circle
            className="ring-value"
            cx="64"
            cy="64"
            r={radius}
            strokeDasharray={`${dash} ${circumference - dash}`}
          />
        ) : null}
      </svg>
      <div className="ring-center">
        <strong>{available ? `${value}%` : '—'}</strong>
        <span>{available ? `${completed} / ${total} labs` : 'Database unavailable'}</span>
      </div>
    </div>
  );
}
