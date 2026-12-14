import Link from 'next/link';
import ProgressRing from '@/components/dashboard/ProgressRing';
import StatCard from '@/components/dashboard/StatCard';
import LabCard from '@/components/dashboard/LabCard';
import ResetProgressButton from '@/components/dashboard/ResetProgressButton';
import LocalProgressSync from '@/components/dashboard/LocalProgressSync';
import { LABS, CATEGORIES } from '@/content/labs';
import { apiGet } from '@/lib/api';

export const metadata = {
  title: 'Dashboard',
};

export default async function DashboardPage() {
  const [meta, progress] = await Promise.all([apiGet('/api/meta'), apiGet('/api/progress')]);

  const apiOnline = meta.ok;
  const progressAvailable = progress.ok;
  const completedIds = new Set(
    progressAvailable ? progress.data.labs.map((row) => row.labId) : []
  );
  const completed = completedIds.size;
  const percent = progressAvailable ? progress.data.percent : null;
  const vulnerableEnabled = Boolean(meta.data?.vulnerableEnabled);

  const categorySummary = CATEGORIES.map((category) => {
    const labs = LABS.filter((lab) => lab.category === category);
    return { category, count: labs.length, tone: labs[0]?.tone ?? 'blue' };
  });

  return (
    <div className="page">
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Security Testing Playground · local only</p>
          <h1>Break it. Understand it. Fix it.</h1>
          <p className="lede">
            A small user-management application with real Express endpoints and a real MySQL
            database, plus seven focused vulnerability labs. Sign in, attack the feature, read the
            vulnerable source, then repeat the same test against the fixed route.
          </p>
          <div className="hero-actions">
            <Link href="/login" className="button button-primary">
              Sign in to the playground
            </Link>
            <Link href={`/labs/${LABS[0].slug}`} className="button button-hero-ghost">
              Start with Lab 01
            </Link>
          </div>
          <p className="hero-note">
            Labs 01–02 run the full studio and live endpoints. Labs 03–07 keep the reading shell until
            their features are added.
          </p>
        </div>

        <div className="hero-progress">
          <ProgressRing
            percent={percent}
            completed={completed}
            total={LABS.length}
            available={progressAvailable}
          />
          <p className="hero-progress-label">
            {progressAvailable
              ? completed === 0
                ? 'Complete a knowledge check to start tracking progress.'
                : 'Keep going — each completed lab is saved in MySQL.'
              : 'Progress appears once the API can reach MySQL.'}
          </p>
        </div>
      </section>

      <section className="playground-band" aria-labelledby="playground-heading">
        <div className="playground-band-copy">
          <p className="eyebrow eyebrow-dark">The application you attack</p>
          <h2 id="playground-heading">Security Testing Playground</h2>
          <p>
            A real login feature backed by Express and MySQL. Sign in with a dummy account, then use
            the vulnerable route with an injection payload, inspect the executed SQL, and repeat the
            same request against the fixed route.
          </p>
        </div>
        <div className="playground-band-actions">
          <Link href="/login" className="button button-primary">
            Sign in to the playground
          </Link>
          <Link href="/labs/sqli" className="button button-ghost">
            Open Lab 01
          </Link>
        </div>
        <ul className="playground-band-list">
          <li>
            <strong>Live target</strong>
            <span>Express API and MySQL on loopback</span>
          </li>
          <li>
            <strong>Two implementations</strong>
            <span>Separate vulnerable and secure routes</span>
          </li>
          <li>
            <strong>Observable impact</strong>
            <span>Session, database row, raw JSON</span>
          </li>
        </ul>
      </section>

      {!apiOnline ? (
        <div className="alert alert-danger">
          <strong>The API is not reachable.</strong>
          <span>{meta.error?.message}</span>
          <code>cd server &amp;&amp; npm run dev</code>
        </div>
      ) : null}

      {apiOnline && !progressAvailable ? (
        <div className="alert alert-warning">
          <strong>MySQL progress is unavailable.</strong>
          <span>
            {progress.error?.message ??
              'The API is running, but it cannot read lab_progress from MySQL.'}
          </span>
          <span className="alert-fine">
            Start the isolated lab database with <code>database\start-lab-db.cmd</code>, then reload.
            The interactive studio still saves detailed progress in this browser, but the dashboard
            needs MySQL.
          </span>
        </div>
      ) : null}

      <LocalProgressSync progressAvailable={progressAvailable} totalLabs={LABS.length} />

      {apiOnline && vulnerableEnabled ? (
        <div className="alert alert-warning">
          <strong>Vulnerable mode is ON.</strong>
          <span>
            The API still refuses non-loopback requests, but keep this setting off when you are not
            running an experiment.
          </span>
        </div>
      ) : null}

      {apiOnline && !vulnerableEnabled ? (
        <div className="alert alert-info">
          <strong>Vulnerable mode is off (the safe default).</strong>
          <span>
            Set <code>ALLOW_VULNERABLE_LABS=true</code> in <code>server/.env</code>, restart the API,
            and the playground login offers the vulnerable implementation.
          </span>
        </div>
      ) : null}

      <section className="stats-grid" aria-label="Lab statistics">
        <StatCard label="Total labs" value={LABS.length} hint="Planned training modules" tone="brand" />
        <StatCard
          label="Completed labs"
          value={progressAvailable ? completed : '—'}
          hint={progressAvailable ? 'Passed knowledge checks' : 'Database unavailable'}
          tone="ok"
        />
        <StatCard
          label="Learning progress"
          value={progressAvailable ? `${percent}%` : '—'}
          hint={`${LABS.length} labs in total`}
          tone="teal"
        />
        <StatCard
          label="Vulnerability categories"
          value={CATEGORIES.length}
          hint="Distinct weakness types"
          tone="amber"
        />
      </section>

      <section className="category-strip" aria-label="Vulnerability categories">
        {categorySummary.map((item) => (
          <span key={item.category} className="chip" data-tone={item.tone}>
            {item.category}
            <strong>{item.count}</strong>
          </span>
        ))}
      </section>

      <section className="labs-section" aria-labelledby="labs-heading">
        <div className="section-title-row">
          <div>
            <p className="eyebrow eyebrow-dark">Curriculum</p>
            <h2 id="labs-heading">Security labs</h2>
            <p className="section-sub">
              Each lab has a vulnerable and a secure mode. Progress is stored in MySQL.
            </p>
          </div>
          {progressAvailable && completed > 0 ? <ResetProgressButton /> : null}
        </div>

        <div className="lab-grid">
          {LABS.map((lab) => (
            <LabCard
              key={lab.id}
              lab={lab}
              completed={completedIds.has(lab.id)}
              progressAvailable={progressAvailable}
            />
          ))}
        </div>
      </section>

      <section className="panel how-panel" aria-labelledby="how-heading">
        <div className="section-head">
          <span className="section-num" aria-hidden="true">?</span>
          <h2 id="how-heading">How to use this lab</h2>
        </div>
        <ol className="how-list">
          <li>
            <strong>Read the overview and expected result.</strong>
            <span>Know what should happen before you touch an input.</span>
          </li>
          <li>
            <strong>Run the same test in both modes.</strong>
            <span>Vulnerable mode proves the bug; secure mode proves the fix.</span>
          </li>
          <li>
            <strong>Verify on the API, not just the UI.</strong>
            <span>A hidden button is not a security control. The backend must reject the request.</span>
          </li>
        </ol>
      </section>
    </div>
  );
}
