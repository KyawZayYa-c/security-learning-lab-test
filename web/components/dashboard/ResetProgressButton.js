'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { apiPost } from '@/lib/api';
import { resetAllRecords } from '@/lib/progress';

export default function ResetProgressButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleReset() {
    if (
      !window.confirm(
        'Clear all saved lab progress? This deletes MySQL progress rows and the detailed progress saved in this browser.'
      )
    ) {
      return;
    }

    setBusy(true);
    setError('');
    resetAllRecords();

    const result = await apiPost('/api/progress/reset');
    if (!result.ok) {
      setError(
        `Local progress cleared. MySQL reset failed: ${result.error?.message ?? 'unknown error'}`
      );
      setBusy(false);
      router.refresh();
      return;
    }

    router.refresh();
    setBusy(false);
  }

  return (
    <div className="reset-wrap">
      <button type="button" className="button button-ghost button-small" onClick={handleReset} disabled={busy}>
        {busy ? 'Clearing…' : 'Reset progress'}
      </button>
      {error ? <p className="inline-error">{error}</p> : null}
    </div>
  );
}
