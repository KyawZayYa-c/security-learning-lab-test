'use client';

import { useState } from 'react';
import { apiPost } from '@/lib/api';
import { recordPracticeResult } from '@/lib/progress';
import { evaluateJudge } from '@/lib/studioJudge';

function initialValues(exercises) {
  const map = {};
  for (const exercise of exercises) {
    map[exercise.id] = {};
    for (const field of exercise.fields) {
      map[exercise.id][field.name] = field.defaultValue ?? '';
    }
  }
  return map;
}

function StatusBadge({ result }) {
  if (!result) return null;
  const ok = result.ok === true;
  return (
    <span className={`response-status ${ok ? 'is-ok' : 'is-bad'}`.trim()}>
      {result.status === 0 ? 'API offline' : `HTTP ${result.status}`}
    </span>
  );
}

export default function PracticeView({
  lab,
  practice,
  mode,
  vulnerableEnabled,
  apiOnline,
  labId,
  record,
  selectedExerciseId,
  summary,
}) {
  const exercises = practice.exercises;
  const [activeId, setActiveId] = useState(selectedExerciseId ?? exercises[0]?.id);
  const [practiceMode, setPracticeMode] = useState(
    mode === 'vulnerable' && !vulnerableEnabled ? 'secure' : mode
  );
  const [valuesByExercise, setValuesByExercise] = useState(() => initialValues(exercises));
  const [result, setResult] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [hintLevel, setHintLevel] = useState(0);
  const [loading, setLoading] = useState(false);
  const [lastPreset, setLastPreset] = useState(null);

  const exercise = exercises.find((item) => item.id === activeId) ?? exercises[0];
  const values = valuesByExercise[exercise.id] ?? {};
  // {mode} picks the handler; any other {name} is filled from the field with
  // that name, so a lab can put the object id in the URL (IDOR practice).
  const endpoint = exercise.endpoint
    .replace('{mode}', practiceMode)
    .replace(/\{(\w+)\}/g, (match, name) =>
      values[name] === undefined ? match : encodeURIComponent(values[name])
    );
  const practiceRecord = record?.practice?.exercises?.[exercise.id] ?? { modes: {} };
  const completedModes = {
    vulnerable: Boolean(practiceRecord.modes?.vulnerable?.achieved),
    secure: Boolean(practiceRecord.modes?.secure?.achieved),
  };

  function selectExercise(id) {
    setActiveId(id);
    setResult(null);
    setFeedback(null);
    setHintLevel(0);
    setLastPreset(null);
  }

  function setField(name, value) {
    setValuesByExercise((previous) => ({
      ...previous,
      [exercise.id]: { ...(previous[exercise.id] ?? {}), [name]: value },
    }));
    setResult(null);
    setFeedback(null);
  }

  function applyPreset(preset) {
    setValuesByExercise((previous) => ({
      ...previous,
      [exercise.id]: { ...preset.values },
    }));
    setLastPreset({ label: preset.label, note: preset.note });
    setResult(null);
    setFeedback(null);
    setHintLevel(0);
  }

  function resetValues() {
    const fresh = {};
    for (const field of exercise.fields) fresh[field.name] = field.defaultValue ?? '';
    setValuesByExercise((previous) => ({ ...previous, [exercise.id]: fresh }));
    setResult(null);
    setFeedback(null);
    setHintLevel(0);
    setLastPreset(null);
  }

  async function runRequest(event) {
    event.preventDefault();
    setLoading(true);
    setResult(null);
    setFeedback(null);

    // Every result below comes from the real API and MySQL. If they are down,
    // the page says so; it never substitutes a canned "attack succeeded" result.
    const final = await apiPost(endpoint, values);
    const achieved = evaluateJudge(final, exercise.judge?.[practiceMode]);
    recordPracticeResult(labId, exercise.id, practiceMode, {
      achieved,
      status: final.status,
      simulated: false,
    });

    setResult(final);
    setFeedback({ achieved, simulated: false });
    setLoading(false);
  }

  const hints = exercise.hints ?? [];
  const visibleHints = hints.slice(0, hintLevel);

  return (
    <div className="practice-layout">
      <div className="practice-main">
        <div className="studio-lead-row">
          <div>
            <p className="mini-label">Hands-on practice</p>
            <h3>{exercise.title}</h3>
          </div>
          <div className="mode-switch" role="group" aria-label="Request mode">
            <button
              type="button"
              className={practiceMode === 'vulnerable' ? 'is-active is-vulnerable' : ''}
              onClick={() => {
                setPracticeMode('vulnerable');
                setResult(null);
                setFeedback(null);
              }}
              disabled={!vulnerableEnabled}
              title={vulnerableEnabled ? undefined : 'Enable ALLOW_VULNERABLE_LABS in server/.env'}
            >
              Vulnerable
            </button>
            <button
              type="button"
              className={practiceMode === 'secure' ? 'is-active is-secure' : ''}
              onClick={() => {
                setPracticeMode('secure');
                setResult(null);
                setFeedback(null);
              }}
            >
              Secure
            </button>
          </div>
        </div>

        <div className="objective-box">
          <span className="objective-label">Learning objective</span>
          <p>{exercise.objective}</p>
          <p className="burmese-note burmese-compact" lang="my">{exercise.myObjective}</p>
        </div>

        <p className="practice-setup">{exercise.setup}</p>

        <div className="preset-block">
          <span className="mini-label">Presets</span>
          <div className="preset-row">
            {exercise.presets.map((preset) => (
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
          {lastPreset ? (
            <p className="preset-note"><strong>{lastPreset.label}:</strong> {lastPreset.note}</p>
          ) : null}
        </div>

        <form className="request-form" onSubmit={runRequest}>
          <div className="request-line">
            <span className="method-badge">POST</span>
            <code className="endpoint-code">{endpoint}</code>
          </div>

          <div className="field-grid">
            {exercise.fields.map((field) => (
              <label className="field" key={field.name}>
                <span className="field-label">{field.label}</span>
                {field.type === 'textarea' ? (
                  <textarea
                    value={values[field.name] ?? ''}
                    onChange={(event) => setField(field.name, event.target.value)}
                    placeholder={field.placeholder}
                    rows={field.name === 'bio' ? 3 : 2}
                  />
                ) : (
                  <input
                    type="text"
                    value={values[field.name] ?? ''}
                    onChange={(event) => setField(field.name, event.target.value)}
                    placeholder={field.placeholder}
                    autoComplete="off"
                    spellCheck="false"
                  />
                )}
                {field.help ? <span className="field-help">{field.help}</span> : null}
              </label>
            ))}
          </div>

          <details className="body-preview">
            <summary>Request body preview</summary>
            <pre>{JSON.stringify(values, null, 2)}</pre>
          </details>

          <div className="request-actions">
            <button type="submit" className="button button-primary" disabled={loading}>
              {loading ? 'Sending…' : `Send to ${practiceMode} endpoint`}
            </button>
            <button type="button" className="button button-ghost" onClick={resetValues}>
              Reset values
            </button>
          </div>
        </form>

        {result ? (
          <section className="response-card" aria-live="polite">
            <div className="response-head">
              <StatusBadge result={result} />
              <span className="response-mode">{practiceMode} mode</span>
            </div>

            {result.status === 0 || result.error?.code === 'DB_UNAVAILABLE' ? (
              <div className="alert alert-danger compact-alert">
                <strong>No live result: the API or MySQL is unavailable.</strong>
                <span>
                  This page does not guess outcomes. Start the lab database and API
                  (<code>database/start-lab-db.cmd</code>, then <code>npm run dev</code> in
                  <code> server</code>), then send the request again.
                </span>
              </div>
            ) : null}

            {result.teaching?.note ? (
              <p className="response-note">{result.teaching.note}</p>
            ) : null}

            {result.teaching?.executedQuery ? (
              <div className="sql-echo">
                <span className="mini-label">Executed SQL</span>
                <pre>{result.teaching.executedQuery}</pre>
              </div>
            ) : null}

            {result.error ? (
              <div className="error-box">
                <strong>{result.error.code}</strong>
                <p>{result.error.message}</p>
                {result.error.details?.fields ? (
                  <ul>
                    {Object.entries(result.error.details.fields).map(([field, message]) => (
                      <li key={field}><strong>{field}</strong>: {message}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            <details className="json-details" open>
              <summary>Response JSON</summary>
              <pre className="json-view">{JSON.stringify(result, null, 2)}</pre>
            </details>

            {feedback ? (
              <div className={`feedback ${feedback.achieved ? 'feedback-ok' : 'feedback-bad'}`.trim()}>
                <strong>{feedback.achieved ? 'Objective achieved' : 'Not there yet'}</strong>
                <p>
                  {feedback.achieved
                    ? exercise.successMessage?.[practiceMode]
                    : exercise.failMessage?.[practiceMode]}
                </p>
              </div>
            ) : null}
          </section>
        ) : null}

        <section className="hint-box">
          <div className="hint-head">
            <div>
              <span className="mini-label">Progressive hints</span>
              <p>Hints reveal one level at a time. Try once before asking.</p>
            </div>
            <button
              type="button"
              className="button button-ghost button-small"
              onClick={() => setHintLevel((level) => Math.min(hints.length, level + 1))}
              disabled={hintLevel >= hints.length}
            >
              {hintLevel >= hints.length ? 'All hints shown' : `Show hint ${hintLevel + 1} of ${hints.length}`}
            </button>
          </div>
          {visibleHints.length ? (
            <ol className="hint-list">
              {visibleHints.map((hint, index) => (
                <li key={hint}>
                  <span aria-hidden="true">{index + 1}</span>
                  <p>{hint}</p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="hint-empty">No hints revealed yet.</p>
          )}
        </section>

        <div className="result-grid practice-expectations">
          <div className="result-card result-vulnerable">
            <span className="result-label">Expected · vulnerable</span>
            <p>{lab.expected.vulnerable}</p>
          </div>
          <div className="result-card result-secure">
            <span className="result-label">Expected · secure</span>
            <p>{lab.expected.secure}</p>
          </div>
        </div>
      </div>

      <aside className="practice-aside">
        <div className="studio-note">
          <div className="aside-head-row">
            <strong>Exercises</strong>
            <span className="tiny-count">{summary.modes.practice.completed}/{summary.modes.practice.total}</span>
          </div>
          <div className="exercise-list">
            {exercises.map((item) => {
              const row = record?.practice?.exercises?.[item.id];
              const vDone = Boolean(row?.modes?.vulnerable?.achieved);
              const sDone = Boolean(row?.modes?.secure?.achieved);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`exercise-item ${item.id === activeId ? 'is-active' : ''}`.trim()}
                  onClick={() => selectExercise(item.id)}
                >
                  <span className="exercise-item-title">{item.title}</span>
                  <span className="mode-dots" aria-label={`vulnerable ${vDone ? 'achieved' : 'not yet'}, secure ${sDone ? 'achieved' : 'not yet'}`}>
                    <i data-done={vDone ? 'true' : 'false'} title="Vulnerable" />
                    <i data-done={sDone ? 'true' : 'false'} title="Secure" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="studio-note">
          <strong>This exercise</strong>
          <dl className="mini-facts">
            <div><dt>Vulnerable</dt><dd>{completedModes.vulnerable ? 'Achieved' : 'Not yet'}</dd></div>
            <div><dt>Secure</dt><dd>{completedModes.secure ? 'Achieved' : 'Not yet'}</dd></div>
            <div><dt>Attempts</dt><dd>{practiceRecord.attempts ?? 0}</dd></div>
          </dl>
        </div>

        <div className="studio-note studio-note-muted">
          <strong>API status</strong>
          <p>
            {apiOnline
              ? 'The API is reachable. Requests run against the real backend and the lab database.'
              : 'The API is offline. Start the API in server/ to send real requests; there is no offline simulation.'}
          </p>
        </div>
      </aside>
    </div>
  );
}
