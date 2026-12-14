'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import Badge from '@/components/ui/Badge';
import { isLabRecordComplete, readLabRecord, subscribeProgress } from '@/lib/progress';

export default function LabCard({ lab, completed, progressAvailable }) {
  const [localComplete, setLocalComplete] = useState(false);

  useEffect(() => {
    const read = () => setLocalComplete(isLabRecordComplete(readLabRecord(lab.id)));
    read();
    return subscribeProgress(read);
  }, [lab.id]);

  const done = Boolean(completed || localComplete);
  const statusLabel = completed ? 'Completed' : localComplete ? 'Completed locally' : 'Not started';

  return (
    <Link href={`/labs/${lab.slug}`} className="lab-card" data-tone={lab.tone}>
      <div className="lab-card-top">
        <span className="lab-number">{lab.number}</span>
        {progressAvailable || localComplete ? (
          <Badge tone={done ? 'ok' : 'muted'}>{statusLabel}</Badge>
        ) : null}
      </div>

      <h3>{lab.title.en}</h3>
      <p className="lab-card-my" lang="my">{lab.title.my}</p>
      <p className="lab-card-summary">{lab.overview.en}</p>

      <div className="lab-card-meta">
        <Badge tone="neutral">{lab.category}</Badge>
        <Badge tone="neutral">{lab.difficulty}</Badge>
      </div>

      <div className="lab-card-foot">
        <span>Open lab</span>
        <span aria-hidden="true">→</span>
      </div>
    </Link>
  );
}
