'use client';

import { useEffect, useMemo, useState } from 'react';
import { computeLabSummary, readLabRecord, subscribeProgress } from './progress';

/**
 * Reads the local record after mount (localStorage is not available during SSR),
 * then re-reads whenever any studio action writes progress.
 */
export function useLabProgress(labId, studio, vulnerableEnabled) {
  const [record, setRecord] = useState(null);
  const [mounted, setMounted] = useState(false);

  // localStorage is an external, browser-only store: it cannot be read during
  // SSR and must be hydrated after mount. The setState calls below are the
  // intended synchronisation point, not cascading render bookkeeping.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setMounted(true);
    setRecord(readLabRecord(labId));
    return subscribeProgress(() => setRecord(readLabRecord(labId)));
  }, [labId]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const summary = useMemo(
    () => computeLabSummary(record, studio, { vulnerableEnabled }),
    [record, studio, vulnerableEnabled]
  );

  return { record: record ?? null, summary, mounted };
}
