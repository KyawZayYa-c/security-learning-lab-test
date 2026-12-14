'use client';

import { useState } from 'react';
import { apiPost } from '@/lib/api';
import { markSynced, recordAssessment } from '@/lib/progress';

function keywordMatches(answer, keywords) {
  const text = String(answer ?? '').toLowerCase();
  return keywords.filter((keyword) => text.includes(keyword.toLowerCase()));
}

function gradeQuestion(question, answer) {
  if (question.type === 'short') {
    const matches = keywordMatches(answer, question.answerKeywords ?? []);
    const needed = question.minKeywords ?? Math.min(2, (question.answerKeywords ?? []).length || 1);
    return { correct: matches.length >= needed, matches: matches.length };
  }
  return { correct: answer === question.answerId, matches: 0 };
}

export default function AssessmentView({ assessment, lab, labId, summary, onNavigate, apiOnline }) {
  const questions = assessment.questions;
  const max = questions.reduce((sum, question) => sum + question.points, 0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function setAnswer(questionId, value) {
    setAnswers((previous) => ({ ...previous, [questionId]: value }));
    setError('');
  }

  async function submit() {
    const missing = questions.filter((question) => String(answers[question.id] ?? '').trim() === '');
    if (missing.length > 0) {
      setError(`Answer all ${questions.length} questions before submitting (${missing.length} left).`);
      return;
    }

    setSubmitting(true);
    const graded = questions.map((question) => {
      const grade = gradeQuestion(question, answers[question.id]);
      return {
        id: question.id,
        correct: grade.correct,
        matches: grade.matches,
        earned: grade.correct ? question.points : 0,
      };
    });
    const score = graded.reduce((sum, row) => sum + row.earned, 0);
    const passed = Math.round((score / max) * 100) >= assessment.passPercent;

    recordAssessment(labId, { answers, score, max, passed });

    let sync = { attempted: false, ok: false };
    if (passed) {
      const percent = Math.round((score / max) * 100);
      const response = await apiPost(`/api/progress/${lab.id}/complete`, { score: percent });
      sync = {
        attempted: true,
        ok: response.ok,
        status: response.status,
        code: response.error?.code ?? null,
        message: response.ok
          ? 'Completion summary saved to MySQL.'
          : 'Completion saved in this browser only; MySQL is unavailable.',
      };
      if (response.ok) markSynced(labId);
    }

    setResult({ score, max, passed, graded, sync });
    setSubmitting(false);
  }

  function retake() {
    setAnswers({});
    setResult(null);
    setError('');
  }

  const bestScore = summary.modes.assessment.bestScore;

  return (
    <div className="assessment-wrap">
      <div className="studio-lead-row">
        <div>
          <p className="mini-label">Knowledge assessment</p>
          <h3>Prove you can identify and fix it</h3>
          <p className="studio-sub">
            {questions.length} questions · {max} points · pass at {assessment.passPercent}%. Explanations appear
            only after you submit.
          </p>
        </div>
        <div className="score-chip" data-done={summary.modes.assessment.passed ? 'true' : 'false'}>
          <strong>{bestScore} / {max}</strong>
          <span>
            {summary.modes.assessment.passed
              ? 'Passed'
              : summary.modes.assessment.serverCompleted
                ? 'Complete in MySQL'
                : `Best so far · ${summary.modes.assessment.attempts} attempt(s)`}
          </span>
        </div>
      </div>

      {summary.modes.assessment.serverCompleted && !summary.modes.assessment.passed ? (
        <div className="alert alert-info compact-alert">
          <strong>MySQL already marks this lab complete.</strong>
          <span>
            The detailed local record starts fresh in this browser. You can retake the assessment to
            build local notes and a new score.
          </span>
        </div>
      ) : null}

      {!result ? (
        <>
          {error ? <p className="inline-error" role="alert">{error}</p> : null}
          <div className="assessment-list">
            {questions.map((question, index) => (
              <article className="assessment-q" key={question.id}>
                <header>
                  <span className="challenge-index" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                  <div>
                    <div className="challenge-meta">
                      <span className="challenge-type">
                        {question.type === 'mcq'
                          ? 'Multiple choice'
                          : question.type === 'practical'
                            ? 'Practical testing'
                            : 'Short answer'}
                      </span>
                      <span className="challenge-points">{question.points} pts</span>
                    </div>
                    <h4>{question.prompt}</h4>
                  </div>
                </header>

                {question.scenario ? <p className="scenario-box">{question.scenario}</p> : null}

                {question.type === 'short' ? (
                  <label className="field">
                    <span className="field-label">Your answer</span>
                    <textarea
                      rows={3}
                      value={answers[question.id] ?? ''}
                      onChange={(event) => setAnswer(question.id, event.target.value)}
                      placeholder="One or two precise sentences…"
                    />
                  </label>
                ) : (
                  <div className="option-list" role="radiogroup" aria-label="Assessment options">
                    {question.options.map((option) => (
                      <label className="option" key={option.id}>
                        <input
                          type="radio"
                          name={`assessment-${question.id}`}
                          value={option.id}
                          checked={answers[question.id] === option.id}
                          onChange={() => setAnswer(question.id, option.id)}
                        />
                        <span>{option.label}</span>
                      </label>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>

          <div className="assessment-actions">
            <button type="button" className="button button-primary" onClick={submit} disabled={submitting}>
              {submitting ? 'Grading…' : 'Submit assessment'}
            </button>
            <span className="fine-print">
              {apiOnline
                ? 'Passing also sends a one-line completion summary to MySQL.'
                : 'The API is offline; a pass is saved in this browser.'}
            </span>
          </div>
        </>
      ) : (
        <div className="assessment-result" aria-live="polite">
          <div className={`score-panel ${result.passed ? 'is-pass' : 'is-fail'}`.trim()}>
            <div className="score-ring" aria-hidden="true">
              <strong>{Math.round((result.score / result.max) * 100)}%</strong>
              <span>{result.score} / {result.max}</span>
            </div>
            <div className="score-copy">
              <h4>{result.passed ? 'Assessment passed' : 'Not passed yet'}</h4>
              <p>
                {result.passed
                  ? 'You can identify the cause, choose the fix, and explain the test evidence.'
                  : `You need ${assessment.passPercent}% to pass. Use the explanations below, then retake.`}
              </p>
              <div className="score-bar" aria-hidden="true">
                <span style={{ width: `${Math.round((result.score / result.max) * 100)}%` }} />
              </div>
              <p className={`sync-note ${result.sync.ok ? 'is-ok' : ''}`.trim()}>
                {result.sync.attempted
                  ? result.sync.message
                  : 'Saved locally. A retake that passes will sync to the dashboard.'}
              </p>
            </div>
          </div>

          <div className="review-list">
            {questions.map((question, index) => {
              const grade = result.graded.find((row) => row.id === question.id);
              const userAnswer = answers[question.id];
              return (
                <article className="review-q" key={question.id}>
                  <header>
                    <span className={`review-mark ${grade.correct ? 'is-ok' : 'is-bad'}`.trim()} aria-hidden="true">
                      {grade.correct ? '✓' : '×'}
                    </span>
                    <div>
                      <p className="mini-label">Question {index + 1} · {grade.correct ? 'Correct' : 'Review'}</p>
                      <h4>{question.prompt}</h4>
                    </div>
                    <span className="challenge-points">{grade.earned}/{question.points}</span>
                  </header>

                  {question.type === 'short' ? (
                    <>
                      <div className="answer-compare">
                        <div>
                          <span className="mini-label">Your answer</span>
                          <p>{userAnswer}</p>
                        </div>
                        <div>
                          <span className="mini-label">Model answer</span>
                          <p>{question.modelAnswer}</p>
                        </div>
                      </div>
                      <p className="fine-print">
                        Key ideas matched: {grade.matches}. This is a learning check, not an automated
                        essay grader; compare your reasoning with the model.
                      </p>
                    </>
                  ) : (
                    <div className="option-list is-review">
                      {question.options.map((option) => {
                        const correctOption = option.id === question.answerId;
                        const wrongChoice = option.id === userAnswer && !correctOption;
                        return (
                          <div
                            className={`option ${correctOption ? 'is-correct' : ''} ${wrongChoice ? 'is-wrong' : ''}`.trim()}
                            key={option.id}
                          >
                            <span className="option-letter" aria-hidden="true">{option.id.toUpperCase()}</span>
                            <span>{option.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="review-explanation">
                    <span className="mini-label">Why</span>
                    <p>{question.explanation}</p>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="assessment-actions">
            <button type="button" className="button button-primary" onClick={retake}>
              Retake assessment
            </button>
            {!result.passed ? (
              <>
                <button type="button" className="button button-ghost" onClick={() => onNavigate('learn')}>
                  Review the lesson
                </button>
                <button type="button" className="button button-ghost" onClick={() => onNavigate('challenge')}>
                  Try Challenge Mode
                </button>
              </>
            ) : null}
          </div>
        </div>
      )}

      <div className="studio-note studio-note-muted">
        <strong>What completion means</strong>
        <p>
          A pass marks the lab complete in this browser and posts a summary score to MySQL when the
          database is reachable. Detailed answers, hints, and attempts stay local to this machine.
        </p>
      </div>
    </div>
  );
}
