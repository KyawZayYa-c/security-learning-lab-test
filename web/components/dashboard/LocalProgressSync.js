'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiPost } from '@/lib/api';
import {
  isLabRecordComplete,
  markSynced,
  normalizeLab,
  readStore,
  subscribeProgress,
} from '@/lib/progress';
import Badge from '@/components/ui/Badge';

/**
 * Keeps the local-first story honest:
 *  - when MySQL is reachable, push passed assessments that were completed offline;
 *  - when it is not, show the local count instead of pretending there is none.
 */
export default function LocalProgressSync({ progressAvailable, totalLabs }) {
  const router = useRouter();
  const [store, setStore] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState('');
  const attemptedRef = useRef(false);

  useEffect(() => {
    const read = () => setStore(readStore());
    read();
    return subscribeProgress(read);
  }, []);

  const labs = useMemo(() => {
    if (!store) return [];
    return Object.entries(store.labs).map(([id, raw]) => ({ id, record: normalizeLab(raw) }));
  }, [store]);

  const localComplete = labs.filter(({ record }) => isLabRecordComplete(record)).length;
  const unsynced = labs.filter(
    ({ record }) => record.assessment?.passed && !record.synced
  );

  useEffect(() => {
    if (!progressAvailable || !store || attemptedRef.current || unsynced.length === 0) return;
    attemptedRef.current = true;

    async function sync() {
      setSyncing(true);
      let saved = 0;
      for (const { id, record } of unsynced) {
        const max = record.assessment.maxScore || 1;
        const score = Math.min(100, Math.max(0, Math.round((record.assessment.bestScore / max) * 100)));
        const result = await apiPost(`/api/progress/${id}/complete`, { score });
        if (result.ok) {
          markSynced(id);
          saved += 1;
        }
      }
      setSyncing(false);
      if (saved > 0) {
        setMessage(`${saved} local completion(s) synced to MySQL.`);
        router.refresh();
      } else {
        setMessage('Local completions could not be synced yet.');
      }
    }

    sync();
  }, [progressAvailable, store, unsynced, router]);

  if (!store) return null;

  if (progressAvailable && unsynced.length > 0) {
    return (
      <div className="local-sync-note">
        <span className="live-dot" data-on={syncing ? 'true' : 'false'} aria-hidden="true" />
        <span>{syncing ? 'Syncing local completions to MySQL…' : message || 'Local completions are ready to sync.'}</span>
      </div>
    );
  }

  if (!progressAvailable && localComplete > 0) {
    return (
      <div className="panel local-progress-note">
        <div>
          <strong>Local progress is still being saved.</strong>
          <p>
            {localComplete} of {totalLabs} labs are complete in this browser. The MySQL progress
            table is unavailable, so the dashboard ring cannot include them yet. They will sync when
            the database is reachable.
          </p>
        </div>
        <Badge tone="ok">{localComplete} / {totalLabs}</Badge>
      </div>
    );
  }

  if (progressAvailable && localComplete > 0 && unsynced.length === 0) {
    return (
      <div className="local-sync-note is-quiet">
        <span>{message || `${localComplete} local completion(s) are synced with MySQL.`}</span>
      </div>
    );
  }

  return null;
}
