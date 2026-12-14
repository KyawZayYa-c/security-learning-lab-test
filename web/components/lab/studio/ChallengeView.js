'use client';

import { useState } from 'react';
import { recordChallengeAnswer } from '@/lib/progress';

function keywordMatches(answer, keywords) {
  const text = String(answer ?? '').toLowerCase();
  return keywords.filter((keyword) => text.includes(keyword.toLowerCase())).length;
}

export default function ChallengeView({ challenge, labId, record, summary }) {
  const items = challenge.items;
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState({});
  const [hints, setHints] = useState({});
  const [error, setError] = useState('');

  function setAnswer(itemId, value) {
    setAnswers((previous) => ({ ...previous, [itemId]: value }));
    setError('');
  }

  function revealHint(itemId, max) {
    setHints((previous) => ({
      ...previous,
      [itemId]: Math.min(max, (previous[itemId] ?? 0) + 1),
    }));
  }

  function check(item) {
    const answer = answers[item.id];
    if (item.type === 'choice') {
      if (!answer) {
        setError('Choose one option before checking.');
        return;
      }
    } else if (String(answer ?? '').trim().length < 8) {
      setError('Write at least one sentence before checking.');
      return;
    }

    let correct = false;
    if (item.type === 'choice') {
      correct = answer === item.answerId;
    } else {
      const matches = keywordMatches(answer, item.answerKeywords ?? []);
      const needed = item.minKeywords ?? Math.min(2, (item.answerKeywords ?? []).length || 1);
      correct = matches >= needed;
    }

    const hintsUsed = hints[item.id] ?? 0;
    recordChallengeAnswer(labId, item.id, {
      selected: answer,
      correct,
      hintsUsed,
      points: item.points,
      maxPoints: item.points,
    });
    setChecked((previous) => ({ ...previous, [item.id]: { correct } }));
    setError('');
  }

  function retry(item) {
    setChecked((previous) => {
      const next = { ...previous };
      delete next[item.id];
      return next;
    });
    setAnswers((previous) => ({ ...previous, [item.id]: '' }));
  }

  const challengeModes = summary.modes.challenge;
  const scorePercent = challengeModes.max
    ? Math.round((challengeModes.score / challengeModes.max) * 100)
    : 0;

  return (
    <div className="challenge-wrap">
      <div className="studio-lead-row">
        <div>
          <p className="mini-label">Challenge mode</p>
          <h3>Identify, explain, and choose the fix</h3>
          <p className="studio-sub">
            Answers stay hidden until you check them. Hints are progressive; retries keep your best
            score.
          </p>
        </div>
        <div className="score-chip" data-done={challengeModes.done ? 'true' : 'false'}>
          <strong>{challengeModes.score} / {challengeModes.max}</strong>
          <span>{challengeModes.done ? 'Challenge complete' : `${challengeModes.answered}/${challengeModes.total} answered`}</span>
        </div>
      </div>

      <div className="score-track" aria-hidden="true">
        <span style={{ width: `${scorePercent}%` }} />
      </div>

      {error ? <p className="inline-error" role="alert">{error}</p> : null}

      <div className="challenge-list">
        {items.map((item, index) => {
          const state = checked[item.id];
          const selected = answers[item.id];
          const hintCount = hints[item.id] ?? 0;
          const previous = record?.challenge?.items?.[item.id];

          return (
            <article className="challenge-card" key={item.id}>
              <header className="challenge-head">
                <span className="challenge-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <div className="challenge-meta">
                    <span className="challenge-type">
                      {item.type === 'choice' ? 'Identify / choose' : 'Explain'}
                    </span>
                    <span className="challenge-points">{item.points} pts</span>
                    {previous?.correct && !state ? (
                      <span className="challenge-previous">Previously correct</span>
                    ) : null}
                  </div>
                  <h4>{item.prompt}</h4>
                  {item.myPrompt ? <p className="burmese-inline" lang="my">{item.myPrompt}</p> : null}
                </div>
              </header>

              {item.type === 'choice' ? (
                <div className="option-list" role="radiogroup" aria-label="Answer options">
                  {item.options.map((option) => {
                    const isCorrectOption = state && option.id === item.answerId;
                    const isWrongChoice = Boolean(state && !state.correct && selected === option.id);
                    return (
                      <label
                        key={option.id}
                        className={`option ${isCorrectOption ? 'is-correct' : ''} ${isWrongChoice ? 'is-wrong' : ''}`.trim()}
                      >
                        <input
                          type="radio"
                          name={`challenge-${item.id}`}
                          value={option.id}
                          checked={selected === option.id}
                          onChange={() => setAnswer(item.id, option.id)}
                          disabled={Boolean(state)}
                        />
                        <span>{option.label}</span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <label className="field">
                  <span className="field-label">Your explanation</span>
                  <textarea
                    rows={3}
                    value={selected ?? ''}
                    onChange={(event) => setAnswer(item.id, event.target.value)}
                    disabled={Boolean(state)}
                    placeholder="Write the reason in your own words…"
                  />
                </label>
              )}

              <div className="challenge-actions">
                {!state ? (
                  <button type="button" className="button button-primary button-small" onClick={() => check(item)}>
                    Check answer
                  </button>
                ) : (
                  <button type="button" className="button button-ghost button-small" onClick={() => retry(item)}>
                    Try again
                  </button>
                )}
                <button
                  type="button"
                  className="button button-ghost button-small"
                  onClick={() => revealHint(item.id, item.hints.length)}
                  disabled={hintCount >= item.hints.length}
                >
                  {hintCount >= item.hints.length ? 'All hints shown' : `Hint ${hintCount + 1} of ${item.hints.length}`}
                </button>
              </div>

              {hintCount > 0 ? (
                <ol className="hint-list compact-hints">
                  {item.hints.slice(0, hintCount).map((hint, hintIndex) => (
                    <li key={hint}>
                      <span aria-hidden="true">{hintIndex + 1}</span>
                      <p>{hint}</p>
                    </li>
                  ))}
                </ol>
              ) : null}

              {state ? (
                <div className={`feedback ${state.correct ? 'feedback-ok' : 'feedback-bad'}`.trim()} aria-live="polite">
                  <strong>{state.correct ? 'Correct' : 'Not quite — review the reasoning'}</strong>
                  {item.type === 'short' ? (
                    <div className="model-answer">
                      <span className="mini-label">Model answer</span>
                      <p>{item.modelAnswer}</p>
                    </div>
                  ) : null}
                  <p>{item.explanation}</p>
                  {item.myExplanation ? (
                    <p className="burmese-note burmese-compact" lang="my">{item.myExplanation}</p>
                  ) : null}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      <div className="studio-note studio-note-muted">
        <strong>Scoring</strong>
        <p>
          Each item keeps its best score across attempts. The mode is complete when every item has an
          attempt and your best total is at least 70%. Hints are tracked so you can see how much help
          you needed.
        </p>
      </div>
    </div>
  );
}
