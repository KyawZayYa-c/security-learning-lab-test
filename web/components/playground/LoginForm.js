'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { login } from '@/lib/playground';

const PRESETS = [
  {
    label: 'Valid login',
    username: 'alice',
    password: 'Password123!',
    note: 'The demo account. Both modes accept this.',
  },
  {
    label: 'Comment bypass',
    username: "alice' -- ",
    password: 'anything',
    note: 'The quote closes the username string; -- comments out the password check.',
  },
  {
    label: 'Admin bypass',
    username: "admin' -- ",
    password: 'anything',
    note: 'Same trick, aimed at the admin row.',
  },
  {
    label: 'OR 1=1',
    username: "' OR '1'='1' -- ",
    password: 'x',
    note: 'Matches every row; MySQL returns the first one.',
  },
];

export default function LoginForm({ initialMode, vulnerableEnabled }) {
  const router = useRouter();
  const [mode, setMode] = useState(initialMode === 'vulnerable' ? 'vulnerable' : 'secure');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const endpoint = `/app-api/auth/${mode}/login`;
  const executedQuery =
    result?.error?.details?.executedQuery ?? result?.teaching?.executedQuery ?? null;

  function switchMode(nextMode) {
    setMode(nextMode);
    setResult(null);
  }

  function applyPreset(preset) {
    setUsername(preset.username);
    setPassword(preset.password);
    setResult(null);
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setResult(null);

    const response = await login(mode, username, password);

    if (response.ok && response.data?.authenticated === true) {
      router.push('/dashboard');
      router.refresh();
      return;
    }

    setResult(response);
    setBusy(false);
  }

  return (
    <div className="auth-column">
      <form className="panel auth-form" onSubmit={submit}>
        <div className="auth-form-head">
          <div>
            <span className="mini-label">Login implementation</span>
            <div className="mode-switch" role="group" aria-label="Login implementation">
              <button
                type="button"
                className={mode === 'vulnerable' ? 'is-active is-vulnerable' : ''}
                aria-pressed={mode === 'vulnerable'}
                onClick={() => switchMode('vulnerable')}
                disabled={!vulnerableEnabled}
                title={
                  vulnerableEnabled
                    ? undefined
                    : 'Enable ALLOW_VULNERABLE_LABS in server/.env, then restart the API'
                }
              >
                Vulnerable
              </button>
              <button
                type="button"
                className={mode === 'secure' ? 'is-active is-secure' : ''}
                aria-pressed={mode === 'secure'}
                onClick={() => switchMode('secure')}
              >
                Secure
              </button>
            </div>
          </div>
          <Link href="/labs/sqli" className="auth-lab-link">
            Guided lab &rarr;
          </Link>
        </div>

        {mode === 'vulnerable' ? (
          <div className="alert alert-danger compact-alert">
            <strong>This endpoint concatenates your input into SQL.</strong>
            <span>
              A successful bypass creates a real session for the matched dummy account. Use only the
              seeded accounts.
            </span>
          </div>
        ) : (
          <div className="alert alert-info compact-alert">
            <strong>Prepared statement.</strong>
            <span>Your input is bound as data, so quotes and comment markers stay literal.</span>
          </div>
        )}

        <label className="field">
          <span className="field-label">Username</span>
          <input
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="alice"
            autoComplete="username"
            spellCheck="false"
            required
          />
        </label>

        <label className="field">
          <span className="field-label">Password</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Password123!"
            autoComplete="current-password"
            required
          />
        </label>

        {mode === 'vulnerable' ? (
          <div className="preset-block">
            <span className="mini-label">Attack presets</span>
            <div className="preset-row">
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="preset-btn"
                  onClick={() => applyPreset(preset)}
                  title={preset.note}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <p className="preset-note">
              Presets only fill the form. The request still goes to the real endpoint and database.
            </p>
          </div>
        ) : null}

        <div className="request-line auth-endpoint">
          <span className="method-badge">POST</span>
          <code className="endpoint-code">{endpoint}</code>
        </div>

        <div className="request-actions">
          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? 'Signing in…' : `Sign in with ${mode} login`}
          </button>
        </div>

        <p className="field-help auth-privacy">
          Dummy accounts only. This lab stores the demo password in plaintext so the injection lesson
          stays isolated; password hashing is Lab 07.
        </p>
      </form>

      {result ? (
        <section className="response-card" aria-live="polite">
          <div className="response-head">
            <span className={`response-status ${result.ok ? 'is-ok' : 'is-bad'}`.trim()}>
              {result.status === 0 ? 'API offline' : `HTTP ${result.status}`}
            </span>
            <span className="response-mode">{mode} login</span>
          </div>

          {result.error ? (
            <div className="error-box">
              <strong>{result.error.code}</strong>
              <p>{result.error.message}</p>
              {result.error.details?.mysqlMessage ? (
                <p className="auth-mysql">{result.error.details.mysqlMessage}</p>
              ) : null}
            </div>
          ) : null}

          {result.teaching?.note ? <p className="response-note">{result.teaching.note}</p> : null}

          {executedQuery ? (
            <div className="sql-echo">
              <span className="mini-label">Executed SQL</span>
              <pre>{executedQuery}</pre>
            </div>
          ) : null}

          <details className="json-details">
            <summary>Raw response JSON</summary>
            <pre className="json-view">{JSON.stringify(result.raw, null, 2)}</pre>
          </details>
        </section>
      ) : null}
    </div>
  );
}
