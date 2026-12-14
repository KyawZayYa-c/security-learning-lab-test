'use client';

import { useState } from 'react';
import CodeBlock from './CodeBlock';
import { recordFixRetest, recordFixReview } from '@/lib/progress';

export default function FixView({ fix, labId, record, summary, onRetest }) {
  const diffs = fix.diffs;
  const [activeId, setActiveId] = useState(diffs[0]?.id);
  const diff = diffs.find((item) => item.id === activeId) ?? diffs[0];
  const reviewed = new Set(record?.fix?.reviewed ?? []);
  const retested = new Set(record?.fix?.retested ?? []);

  if (!diff) return null;

  function retest() {
    recordFixRetest(labId, diff.id);
    onRetest(diff.retestExerciseId);
  }

  return (
    <div className="fix-wrap">
      <div className="studio-lead-row">
        <div>
          <p className="mini-label">Fix mode</p>
          <h3>Compare the implementations line by line</h3>
          <p className="studio-sub">
            Read the highlighted lines, then repeat the same test from Practice Mode. A fix you cannot
            retest is only a claim.
          </p>
        </div>
        <div className="score-chip" data-done={summary.modes.fix.done ? 'true' : 'false'}>
          <strong>{summary.modes.fix.completed} / {summary.modes.fix.total}</strong>
          <span>{summary.modes.fix.done ? 'All diffs reviewed' : 'Review each diff'}</span>
        </div>
      </div>

      <div className="fix-tabs" role="tablist" aria-label="Fix comparisons">
        {diffs.map((item, index) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === activeId}
            className={`fix-tab ${item.id === activeId ? 'is-active' : ''}`.trim()}
            onClick={() => setActiveId(item.id)}
          >
            <span>{String(index + 1).padStart(2, '0')}</span>
            {item.title}
            {reviewed.has(item.id) ? <i aria-label="reviewed">✓</i> : null}
          </button>
        ))}
      </div>

      <article className="fix-panel">
        <header className="fix-head">
          <div>
            <h4>{diff.title}</h4>
            <p>{diff.summary}</p>
          </div>
          <button
            type="button"
            className={`button button-small ${reviewed.has(diff.id) ? 'button-ghost' : 'button-primary'}`}
            onClick={() => recordFixReview(labId, diff.id)}
            disabled={reviewed.has(diff.id)}
          >
            {reviewed.has(diff.id) ? 'Reviewed' : 'Mark reviewed'}
          </button>
        </header>

        <div className="code-compare">
          <CodeBlock
            label={diff.vulnerable.label}
            language={diff.vulnerable.language}
            tone={diff.vulnerable.tone}
            source={diff.vulnerable.source}
            highlight={diff.vulnerable.highlight}
          />
          <CodeBlock
            label={diff.secure.label}
            language={diff.secure.language}
            tone={diff.secure.tone}
            source={diff.secure.source}
            highlight={diff.secure.highlight}
          />
        </div>

        <div className="fix-notes">
          <span className="mini-label">Line-by-line notes</span>
          {diff.notes.map((note) => (
            <div className="fix-note" key={`${note.line}-${note.text}`}>
              <span className="fix-line">L{note.line}</span>
              <p>{note.text}</p>
            </div>
          ))}
        </div>

        <div className="takeaway">
          <span className="mini-label">Takeaway</span>
          <p>{diff.takeaway}</p>
        </div>

        <div className="fix-actions">
          <button type="button" className="button button-primary" onClick={retest}>
            Retest this fix in Practice →
          </button>
          {retested.has(diff.id) ? (
            <span className="retested-note">Retest recorded. Compare the two modes in Practice.</span>
          ) : null}
        </div>
      </article>
    </div>
  );
}
