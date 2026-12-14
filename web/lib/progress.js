/**
 * Local-first progress store.
 *
 * Detailed activity (steps, practice attempts, hints, scores) lives in
 * localStorage so it works even when MySQL is offline. Passing an assessment
 * also posts a one-line completion summary to the API for the dashboard.
 */
const STORAGE_KEY = 'seclab.progress.v2';
const EVENT_NAME = 'seclab:progress';

export const MODE_KEYS = Object.freeze(['learn', 'practice', 'challenge', 'fix', 'assessment']);

export function blankLabRecord() {
  return {
    learn: { steps: [] },
    practice: { exercises: {} },
    challenge: { items: {}, bestScore: 0, maxScore: 0, attempts: 0 },
    fix: { reviewed: [], retested: [] },
    assessment: {
      bestScore: 0,
      maxScore: 0,
      passed: false,
      attempts: 0,
      answers: {},
      submittedAt: null,
    },
    serverCompleted: false,
    synced: false,
    completedAt: null,
  };
}

function blankStore() {
  return { version: 2, updatedAt: null, labs: {} };
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeLab(raw) {
  const blank = blankLabRecord();
  if (!raw || typeof raw !== 'object') return blank;

  return {
    ...blank,
    ...raw,
    learn: { ...blank.learn, ...(raw.learn ?? {}), steps: asArray(raw.learn?.steps) },
    practice: { ...blank.practice, ...(raw.practice ?? {}), exercises: raw.practice?.exercises ?? {} },
    challenge: { ...blank.challenge, ...(raw.challenge ?? {}), items: raw.challenge?.items ?? {} },
    fix: {
      ...blank.fix,
      ...(raw.fix ?? {}),
      reviewed: asArray(raw.fix?.reviewed),
      retested: asArray(raw.fix?.retested),
    },
    assessment: { ...blank.assessment, ...(raw.assessment ?? {}), answers: raw.assessment?.answers ?? {} },
  };
}

export function readStore() {
  if (typeof window === 'undefined') return blankStore();

  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    if (!parsed || parsed.version !== 2 || typeof parsed.labs !== 'object') return blankStore();
    return { ...blankStore(), ...parsed, labs: parsed.labs ?? {} };
  } catch {
    return blankStore();
  }
}

function writeStore(store) {
  if (typeof window === 'undefined') return store;
  const next = { ...store, version: 2, updatedAt: new Date().toISOString() };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: { labId: null } }));
  } catch {
    // Storage can be full or blocked; the UI still works for this page view.
  }
  return next;
}

export function readLabRecord(labId) {
  const store = readStore();
  return normalizeLab(store.labs[labId]);
}

export function updateLabRecord(labId, updater) {
  const store = readStore();
  const current = normalizeLab(store.labs[labId]);
  const next = normalizeLab(updater({ ...current }) ?? current);
  store.labs = { ...store.labs, [labId]: next };
  writeStore(store);
  return next;
}

export function recordLearnStep(labId, stepId) {
  return updateLabRecord(labId, (record) => {
    const set = new Set(record.learn.steps);
    if (set.has(stepId)) set.delete(stepId);
    else set.add(stepId);
    record.learn.steps = [...set];
    return record;
  });
}

export function recordPracticeResult(labId, exerciseId, mode, { achieved, status, simulated = false }) {
  return updateLabRecord(labId, (record) => {
    const previous = record.practice.exercises[exerciseId] ?? { modes: {}, attempts: 0 };
    const previousMode = previous.modes?.[mode];
    record.practice.exercises[exerciseId] = {
      ...previous,
      attempts: (previous.attempts ?? 0) + 1,
      modes: {
        ...(previous.modes ?? {}),
        [mode]: {
          // A live attempt replaces any older simulated result. Simulations no
          // longer exist, so old records must not keep a mode marked complete.
          achieved: Boolean(previousMode?.achieved && !previousMode?.simulated) || Boolean(achieved),
          status: status ?? previousMode?.status ?? null,
          simulated: Boolean(simulated),
          at: new Date().toISOString(),
        },
      },
    };
    return record;
  });
}

export function recordChallengeAnswer(labId, itemId, { selected, correct, hintsUsed, points, maxPoints }) {
  return updateLabRecord(labId, (record) => {
    const previous = record.challenge.items[itemId] ?? { attempts: 0, bestPoints: 0, correct: false };
    const bestPoints = Math.max(previous.bestPoints ?? 0, correct ? points : 0);
    record.challenge.items[itemId] = {
      selected,
      attempts: (previous.attempts ?? 0) + 1,
      correct: Boolean(previous.correct || correct),
      bestPoints,
      hintsUsed: Math.max(previous.hintsUsed ?? 0, hintsUsed ?? 0),
      maxPoints,
      at: new Date().toISOString(),
    };
    record.challenge.attempts = (record.challenge.attempts ?? 0) + 1;
    record.challenge.bestScore = Object.values(record.challenge.items).reduce(
      (sum, item) => sum + (item.bestPoints ?? 0),
      0
    );
    record.challenge.maxScore = Math.max(record.challenge.maxScore ?? 0, maxPoints ?? 0);
    return record;
  });
}

export function recordFixReview(labId, diffId) {
  return updateLabRecord(labId, (record) => {
    const set = new Set(record.fix.reviewed);
    set.add(diffId);
    record.fix.reviewed = [...set];
    return record;
  });
}

export function recordFixRetest(labId, diffId) {
  return updateLabRecord(labId, (record) => {
    const set = new Set(record.fix.retested);
    set.add(diffId);
    record.fix.retested = [...set];
    return record;
  });
}

export function recordAssessment(labId, { answers, score, max, passed }) {
  return updateLabRecord(labId, (record) => {
    const best = Math.max(record.assessment.bestScore ?? 0, score ?? 0);
    const didPass = Boolean(record.assessment.passed || passed);
    record.assessment = {
      ...record.assessment,
      answers,
      bestScore: best,
      maxScore: max ?? record.assessment.maxScore,
      passed: didPass,
      attempts: (record.assessment.attempts ?? 0) + 1,
      submittedAt: new Date().toISOString(),
    };
    if (didPass && !record.completedAt) record.completedAt = new Date().toISOString();
    return record;
  });
}

export function markServerCompleted(labId, { synced = false } = {}) {
  return updateLabRecord(labId, (record) => {
    record.serverCompleted = true;
    if (!record.completedAt) record.completedAt = new Date().toISOString();
    if (synced) record.synced = true;
    return record;
  });
}

export function markSynced(labId) {
  return updateLabRecord(labId, (record) => {
    record.synced = true;
    return record;
  });
}

export function resetLabRecord(labId) {
  const store = readStore();
  delete store.labs[labId];
  writeStore(store);
}

export function resetAllRecords() {
  writeStore(blankStore());
}

export function subscribeProgress(callback) {
  if (typeof window === 'undefined') return () => {};
  const onCustom = () => callback();
  const onStorage = (event) => {
    if (event.key === STORAGE_KEY) callback();
  };
  window.addEventListener(EVENT_NAME, onCustom);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(EVENT_NAME, onCustom);
    window.removeEventListener('storage', onStorage);
  };
}

/** Dashboard-friendly completion without needing the full studio content. */
export function isLabRecordComplete(record) {
  return Boolean(record?.assessment?.passed || record?.serverCompleted);
}

export function localCompletionCount() {
  const store = readStore();
  return Object.values(store.labs).filter((record) => isLabRecordComplete(normalizeLab(record))).length;
}

/**
 * Turn raw local activity into the five-mode summary the studio renders.
 * `vulnerableEnabled` matters: when the API locks vulnerable mode, practice
 * tracks the secure mode only instead of leaving the learner stuck at 0%.
 */
export function computeLabSummary(record, studio, { vulnerableEnabled } = {}) {
  const safe = normalizeLab(record);
  const learnSteps = studio?.learn?.steps ?? [];
  const exercises = studio?.practice?.exercises ?? [];
  const challengeItems = studio?.challenge?.items ?? [];
  const diffs = studio?.fix?.diffs ?? [];
  const requiredModes = vulnerableEnabled ? ['vulnerable', 'secure'] : ['secure'];

  const learnDoneSteps = learnSteps.filter((step) => safe.learn.steps.includes(step.id));
  const learn = {
    done: learnSteps.length > 0 && learnDoneSteps.length === learnSteps.length,
    completed: learnDoneSteps.length,
    total: learnSteps.length,
  };

  const practiceRows = exercises.map((exercise) => {
    const row = safe.practice.exercises[exercise.id] ?? { modes: {} };
    const modes = requiredModes.map((mode) => ({
      mode,
      // Simulated results from the removed offline fallback never count.
      achieved: Boolean(row.modes?.[mode]?.achieved) && !row.modes?.[mode]?.simulated,
      status: row.modes?.[mode]?.status ?? null,
      simulated: Boolean(row.modes?.[mode]?.simulated),
    }));
    return {
      id: exercise.id,
      title: exercise.title,
      attempts: row.attempts ?? 0,
      modes,
      done: modes.every((mode) => mode.achieved),
    };
  });
  const practice = {
    done: practiceRows.length > 0 && practiceRows.every((row) => row.done),
    completed: practiceRows.filter((row) => row.done).length,
    total: practiceRows.length,
  };

  const challengeMax = challengeItems.reduce((sum, item) => sum + (item.points ?? 0), 0);
  const challengeScore = challengeItems.reduce(
    (sum, item) => sum + (safe.challenge.items[item.id]?.bestPoints ?? 0),
    0
  );
  const answeredAll = challengeItems.every((item) => safe.challenge.items[item.id]);
  const challenge = {
    done: challengeItems.length > 0 && answeredAll && challengeScore >= Math.ceil(challengeMax * 0.7),
    score: challengeScore,
    max: challengeMax,
    answered: challengeItems.filter((item) => safe.challenge.items[item.id]).length,
    total: challengeItems.length,
  };

  const reviewed = diffs.filter((diff) => safe.fix.reviewed.includes(diff.id));
  const fix = {
    done: diffs.length > 0 && reviewed.length === diffs.length,
    completed: reviewed.length,
    total: diffs.length,
    retested: safe.fix.retested.length,
  };

  const studioAssessmentMax =
    studio?.assessment?.questions?.reduce((sum, question) => sum + (question.points ?? 0), 0) ?? 0;
  const assessment = {
    done: Boolean(safe.assessment.passed || safe.serverCompleted),
    passed: Boolean(safe.assessment.passed),
    serverCompleted: Boolean(safe.serverCompleted),
    bestScore: safe.assessment.bestScore ?? 0,
    max: safe.assessment.maxScore || studioAssessmentMax,
    attempts: safe.assessment.attempts ?? 0,
  };

  const modes = { learn, practice, challenge, fix, assessment };
  const completedModes = MODE_KEYS.filter((key) => modes[key].done).length;

  return {
    modes,
    completedModes,
    totalModes: MODE_KEYS.length,
    percent: Math.round((completedModes / MODE_KEYS.length) * 100),
    complete: assessment.done && completedModes === MODE_KEYS.length,
    raw: safe,
  };
}

export { normalizeLab };
