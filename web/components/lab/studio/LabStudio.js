'use client';

import { useMemo, useState } from 'react';
import { useLabProgress } from '@/lib/useLabProgress';
import LearnView from './LearnView';
import PracticeView from './PracticeView';
import ChallengeView from './ChallengeView';
import FixView from './FixView';
import AssessmentView from './AssessmentView';
import InstructorView from './InstructorView';

const TABS = [
  { id: 'learn', label: 'Learn', desc: 'Step by step' },
  { id: 'practice', label: 'Practice', desc: 'Real requests' },
  { id: 'challenge', label: 'Challenge', desc: 'Identify + fix' },
  { id: 'fix', label: 'Fix', desc: 'Compare code' },
  { id: 'assessment', label: 'Assessment', desc: 'Check yourself' },
  { id: 'instructor', label: 'Instructor', desc: 'Teach it back' },
];

const VALID_VIEWS = new Set(TABS.map((tab) => tab.id));

function completionFor(view, summary) {
  return Boolean(summary.modes[view]?.done);
}

export default function LabStudio({
  lab,
  studio,
  mode,
  vulnerableEnabled,
  apiOnline,
  serverCompleted,
  progressAvailable,
  initialView,
}) {
  const { record, summary } = useLabProgress(lab.id, studio, vulnerableEnabled);
  const [activeView, setActiveView] = useState(
    initialView && VALID_VIEWS.has(initialView) ? initialView : 'learn'
  );
  const [selectedExerciseId, setSelectedExerciseId] = useState(null);

  const firstIncomplete = useMemo(
    () => TABS.find((tab) => !completionFor(tab.id, summary))?.id ?? 'assessment',
    [summary]
  );
  const allComplete = summary.completedModes === summary.totalModes;

  function switchView(view) {
    if (!VALID_VIEWS.has(view)) return;
    setActiveView(view);
    if (typeof window !== 'undefined') {
      window.requestAnimationFrame(() => {
        document.getElementById('studio-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  function onTabKeyDown(event, index) {
    let nextIndex = index;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TABS.length - 1;
    else return;

    event.preventDefault();
    const next = TABS[nextIndex];
    switchView(next.id);
    document.getElementById(`studio-tab-${next.id}`)?.focus();
  }

  function retest(exerciseId) {
    if (exerciseId) setSelectedExerciseId(exerciseId);
    switchView('practice');
  }

  return (
    <section className="studio panel" aria-labelledby="studio-title">
      <div className="studio-top" id="studio-top">
        <div className="studio-head-row">
          <div className="studio-title">
            <p className="eyebrow eyebrow-dark">Interactive learning studio</p>
            <h2 id="studio-title">Learn it. Break it. Fix it. Explain it.</h2>
            <p className="studio-sub">
              Six modes build one skill: understand the cause, produce the evidence, choose the fix,
              and teach it back.
            </p>
          </div>

          <div className="studio-progress">
            <div className="studio-meter" aria-hidden="true">
              {TABS.filter((tab) => tab.id !== 'instructor').map((tab) => (
                <span key={tab.id} data-done={completionFor(tab.id, summary) ? 'true' : 'false'} />
              ))}
            </div>
            <div className="studio-meter-label">
              <span>{summary.completedModes} / {summary.totalModes} modes complete</span>
              <strong>{summary.percent}%</strong>
            </div>
            <div className="studio-progress-actions">
              <button type="button" className="button button-small" onClick={() => switchView(firstIncomplete)}>
                {summary.completedModes === 0 ? 'Start the studio' : allComplete ? 'Teach it back' : 'Resume'}
              </button>
              <span className="save-state">
                <i data-on={progressAvailable ? 'true' : 'false'} aria-hidden="true" />
                {progressAvailable ? 'Local + MySQL' : 'Local only'}
              </span>
            </div>
          </div>
        </div>

        {serverCompleted ? (
          <div className="alert alert-info compact-alert studio-server-banner">
            <strong>MySQL already marks this lab complete.</strong>
            <span>
              Your detailed studio progress is stored in this browser. Passing the assessment again
              updates the local record and re-syncs the summary.
            </span>
          </div>
        ) : null}

        <div className="studio-context">
          <span className="context-pill">
            Page mode: <strong>{mode}</strong>
          </span>
          <span className="context-pill">
            {vulnerableEnabled ? 'Vulnerable endpoints enabled' : 'Vulnerable endpoints locked'}
          </span>
          <span className="context-pill context-muted">
            Practice lets you switch modes without losing the exercise.
          </span>
        </div>
      </div>

      <div className="studio-tabs" id="studio-tabs" role="tablist" aria-label="Learning modes">
        {TABS.map((tab, index) => {
          const done = completionFor(tab.id, summary);
          const selected = activeView === tab.id;
          return (
            <button
              key={tab.id}
              id={`studio-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`studio-panel-${tab.id}`}
              tabIndex={selected ? 0 : -1}
              className={`studio-tab ${selected ? 'is-active' : ''}`.trim()}
              data-done={done ? 'true' : 'false'}
              onClick={() => switchView(tab.id)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              <span className="studio-tab-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              <span className="studio-tab-text">
                <strong>{tab.label}</strong>
                <small>{tab.desc}</small>
              </span>
              {tab.id === 'instructor' ? null : (
                <span className="studio-tab-dot" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      <div
        className="studio-body"
        id={`studio-panel-${activeView}`}
        role="tabpanel"
        aria-labelledby={`studio-tab-${activeView}`}
        tabIndex={-1}
      >
        {activeView === 'learn' ? (
          <LearnView lab={lab} learn={studio.learn} record={record} labId={lab.id} />
        ) : null}
        {activeView === 'practice' ? (
          <PracticeView
            key={`${lab.id}:${mode}`}
            lab={lab}
            practice={studio.practice}
            mode={mode}
            vulnerableEnabled={vulnerableEnabled}
            apiOnline={apiOnline}
            labId={lab.id}
            record={record}
            selectedExerciseId={selectedExerciseId}
            summary={summary}
          />
        ) : null}
        {activeView === 'challenge' ? (
          <ChallengeView challenge={studio.challenge} labId={lab.id} record={record} summary={summary} />
        ) : null}
        {activeView === 'fix' ? (
          <FixView fix={studio.fix} labId={lab.id} record={record} summary={summary} onRetest={retest} />
        ) : null}
        {activeView === 'assessment' ? (
          <AssessmentView
            assessment={studio.assessment}
            lab={lab}
            labId={lab.id}
            summary={summary}
            onNavigate={switchView}
            apiOnline={apiOnline}
          />
        ) : null}
        {activeView === 'instructor' ? (
          <InstructorView instructor={studio.instructor} lab={lab} />
        ) : null}
      </div>

      <div className="studio-footer">
        <span>
          Detailed progress is saved in this browser. Passing the assessment also posts a completion
          summary to MySQL.
        </span>
        <span>
          {apiOnline ? 'API online' : 'API offline'} · local-only · dummy data
        </span>
      </div>
    </section>
  );
}
