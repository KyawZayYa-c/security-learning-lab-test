'use client';

import { useState } from 'react';
import CodeBlock from './CodeBlock';
import Diagram from './Diagram';
import { recordLearnStep } from '@/lib/progress';

export default function LearnView({ lab, learn, record, labId }) {
  const steps = learn.steps;
  const completed = new Set(record?.learn?.steps ?? []);
  const firstIncomplete = steps.find((step) => !completed.has(step.id)) ?? steps[0];
  const [activeId, setActiveId] = useState(firstIncomplete?.id ?? steps[0]?.id);
  const foundIndex = steps.findIndex((step) => step.id === activeId);
  const activeIndex = foundIndex >= 0 ? foundIndex : 0;
  const step = steps[activeIndex] ?? steps[0];
  const isDone = completed.has(step?.id);

  if (!step) return null;

  function goTo(index) {
    const next = steps[index];
    if (next) setActiveId(next.id);
  }

  return (
    <div className="learn-layout">
      <nav className="learn-steps" aria-label="Lesson steps">
        <div className="learn-steps-head">
          <span className="mini-label">Lesson map</span>
          <strong>{completed.size} / {steps.length} complete</strong>
        </div>
        {steps.map((item, index) => {
          const done = completed.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className={`learn-step-btn ${item.id === activeId ? 'is-active' : ''}`.trim()}
              onClick={() => setActiveId(item.id)}
              aria-current={item.id === activeId ? 'step' : undefined}
            >
              <span className={`step-mark ${done ? 'is-done' : ''}`.trim()} aria-hidden="true">
                {done ? '✓' : String(index + 1).padStart(2, '0')}
              </span>
              <span>{item.title}</span>
            </button>
          );
        })}
        <div className="learn-steps-note">
          Mark each step complete after you can explain it in your own words.
        </div>
      </nav>

      <article className="learn-panel">
        <header className="learn-step-head">
          <div>
            <p className="mini-label">Step {activeIndex + 1} of {steps.length}</p>
            <h3>{step.title}</h3>
            {step.my ? <p className="burmese-inline" lang="my">{step.my}</p> : null}
          </div>
          <button
            type="button"
            className={`button button-small ${isDone ? 'button-ghost' : 'button-primary'}`}
            onClick={() => recordLearnStep(labId, step.id)}
          >
            {isDone ? 'Mark incomplete' : 'Mark step complete'}
          </button>
        </header>

        <div className="learn-body">
          {step.body.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        {step.terms?.length ? (
          <div className="term-grid">
            {step.terms.map((term) => (
              <div className="term-card" key={term.term}>
                <strong>{term.term}</strong>
                <span className="term-my" lang="my">{term.my}</span>
                <p>{term.text}</p>
              </div>
            ))}
          </div>
        ) : null}

        <Diagram diagram={step.diagram} />

        {step.code ? (
          <CodeBlock
            label={step.code.label}
            language={step.code.language}
            tone={step.code.tone}
            source={step.code.source}
          />
        ) : null}

        <div className="learn-nav">
          <button
            type="button"
            className="button button-ghost button-small"
            onClick={() => goTo(activeIndex - 1)}
            disabled={activeIndex === 0}
          >
            ← Previous
          </button>
          <button
            type="button"
            className="button button-small"
            onClick={() => goTo(activeIndex + 1)}
            disabled={activeIndex === steps.length - 1}
          >
            Next step →
          </button>
        </div>
      </article>

      <aside className="learn-side">
        <div className="studio-note">
          <strong>Root cause</strong>
          <p>{lab.rootCause}</p>
        </div>
        <div className="studio-note">
          <strong>Fix checklist</strong>
          <ul className="check-list">
            {lab.fixes.map((fix) => (
              <li key={fix}>
                <span aria-hidden="true">✓</span>
                <span>{fix}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="studio-note studio-note-muted">
          <strong>How to study this page</strong>
          <p>
            Read a step, close the page, and explain it aloud. If you cannot explain it, mark it
            incomplete and return. Recognition is not the same as understanding.
          </p>
        </div>
      </aside>
    </div>
  );
}
