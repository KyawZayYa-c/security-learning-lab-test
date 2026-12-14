'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { postAppApi } from '@/lib/appApi';

export default function ProfileForm({ user }) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setResult(null);

    const response = await postAppApi('/profile/update', { displayName });
    setResult(response);
    setBusy(false);

    if (response.ok) router.refresh();
  }

  return (
    <div className="account-form-block">
      <form className="auth-form account-form" onSubmit={submit}>
        <div className="request-line auth-endpoint">
          <span className="method-badge">POST</span>
          <code className="endpoint-code">/api/app/profile/update</code>
        </div>

        <label className="field">
          <span className="field-label">Display name</span>
          <input
            type="text"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            maxLength={100}
            required
            spellCheck="false"
          />
          <span className="field-help">
            Only your own row can be changed. The account id comes from the session, not the form.
          </span>
        </label>

        <div className="request-actions">
          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save display name'}
          </button>
        </div>
      </form>

      {result ? (
        <section className="response-card" aria-live="polite">
          <div className="response-head">
            <span className={`response-status ${result.ok ? 'is-ok' : 'is-bad'}`.trim()}>
              {result.status === 0 ? 'API offline' : `HTTP ${result.status}`}
            </span>
            <span className="response-mode">profile update</span>
          </div>

          {result.error ? (
            <div className="error-box">
              <strong>{result.error.code}</strong>
              <p>{result.error.message}</p>
            </div>
          ) : (
            <p className="response-note">
              MySQL row updated. Reloading the page reads it back from the database.
            </p>
          )}

          <details className="json-details">
            <summary>Raw response JSON</summary>
            <pre className="json-view">{JSON.stringify(result.raw, null, 2)}</pre>
          </details>
        </section>
      ) : null}
    </div>
  );
}
