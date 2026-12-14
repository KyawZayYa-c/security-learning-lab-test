import Link from 'next/link';

export default function ModeToggle({ slug, mode, vulnerableEnabled }) {
  const base = `/labs/${slug}`;

  return (
    <div className="mode-toggle" role="group" aria-label="Lab mode">
      {vulnerableEnabled ? (
        <Link
          href={`${base}?mode=vulnerable`}
          scroll={false}
          className={`mode-option ${mode === 'vulnerable' ? 'is-active is-vulnerable' : ''}`}
          aria-current={mode === 'vulnerable' ? 'page' : undefined}
        >
          <span className="mode-name">Vulnerable</span>
          <span className="mode-sub">intentionally insecure</span>
        </Link>
      ) : (
        <span
          className="mode-option is-disabled"
          aria-disabled="true"
          title="Set ALLOW_VULNERABLE_LABS=true in server/.env and restart the API"
        >
          <span className="mode-name">Vulnerable</span>
          <span className="mode-sub">locked by server config</span>
        </span>
      )}

      <Link
        href={`${base}?mode=secure`}
        scroll={false}
        className={`mode-option ${mode === 'secure' ? 'is-active is-secure' : ''}`}
        aria-current={mode === 'secure' ? 'page' : undefined}
      >
        <span className="mode-name">Secure</span>
        <span className="mode-sub">defended implementation</span>
      </Link>
    </div>
  );
}
