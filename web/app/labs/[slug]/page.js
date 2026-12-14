import Link from 'next/link';
import { notFound } from 'next/navigation';
import Badge from '@/components/ui/Badge';
import ModeToggle from '@/components/lab/ModeToggle';
import Panel from '@/components/lab/Panel';
import LabStudio from '@/components/lab/studio/LabStudio';
import { getLabBySlug, getAdjacentLabs } from '@/content/labs';
import { getStudio } from '@/content/studio';
import { apiGet } from '@/lib/api';

const SECTION_LINKS = [
  ['overview', 'Vulnerability overview'],
  ['technical', 'Technical explanation'],
  ['how-it-works', 'How it works'],
  ['vulnerable-code', 'Vulnerable code'],
  ['hands-on', 'Hands-on testing'],
  ['expected-result', 'Expected result'],
  ['why', 'Why it happens'],
  ['secure-code', 'Secure code'],
  ['fix', 'How to fix it'],
  ['knowledge-check', 'Knowledge check'],
];

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const lab = getLabBySlug(slug);
  if (!lab) return { title: 'Lab not found' };
  return {
    title: `Lab ${lab.number} · ${lab.title.en}`,
    description: lab.overview.en,
  };
}

export default async function LabPage({ params, searchParams }) {
  const { slug } = await params;
  const lab = getLabBySlug(slug);
  if (!lab) notFound();

  const query = (await searchParams) ?? {};
  const [meta, progress] = await Promise.all([apiGet('/api/meta'), apiGet('/api/progress')]);
  const studio = getStudio(slug);

  const apiOnline = meta.ok;
  const vulnerableEnabled = Boolean(meta.data?.vulnerableEnabled);
  const progressAvailable = progress.ok;
  const completed =
    progressAvailable && progress.data.labs.some((row) => row.labId === lab.id);

  const requestedMode = query.mode === 'vulnerable' || query.mode === 'secure' ? query.mode : null;
  const defaultMode = vulnerableEnabled ? 'vulnerable' : 'secure';
  const requestedEffective = requestedMode ?? defaultMode;
  const mode = requestedEffective === 'vulnerable' && !vulnerableEnabled ? 'secure' : requestedEffective;
  const modeWasForced = requestedEffective === 'vulnerable' && !vulnerableEnabled;

  const endpoint = lab.endpoint.replace('{mode}', mode);
  const endpointDisplay = endpoint.startsWith('POST ') ? endpoint : `POST ${endpoint}`;
  const { previous, next } = getAdjacentLabs(slug);

  const pager = (
    <nav className="lab-pager" aria-label="Lab navigation">
      {previous ? (
        <Link href={`/labs/${previous.slug}`} className="pager-link">
          <span>← Lab {previous.number}</span>
          <strong>{previous.title.en}</strong>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link href={`/labs/${next.slug}`} className="pager-link pager-next">
          <span>Lab {next.number} →</span>
          <strong>{next.title.en}</strong>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );

  return (
    <div className="page lab-page">
      <div className="crumbs">
        <Link href="/">Dashboard</Link>
        <span aria-hidden="true">/</span>
        <span>Lab {lab.number}</span>
      </div>

      <header className="lab-hero panel" data-tone={lab.tone}>
        <div className="lab-hero-main">
          <p className="eyebrow eyebrow-dark">
            Lab {lab.number} · {lab.category}
          </p>
          <h1>{lab.title.en}</h1>
          <p className="lab-my" lang="my">{lab.title.my}</p>
          <p className="lab-summary">{lab.overview.en}</p>

          <div className="lab-meta-row">
            <Badge tone="neutral">{lab.category}</Badge>
            <Badge tone="neutral">{lab.difficulty}</Badge>
            {studio ? (
              <Badge tone="ok">6 interactive modes</Badge>
            ) : (
              <Badge tone="muted">Full lesson: {lab.phase}</Badge>
            )}
            {progressAvailable ? (
              <Badge tone={completed ? 'ok' : 'muted'}>
                {completed ? 'Completed' : 'Not started'}
              </Badge>
            ) : (
              <Badge tone="muted">Progress offline</Badge>
            )}
          </div>
        </div>

        <div className="lab-hero-mode">
          <p className="mini-label">Mode</p>
          <ModeToggle slug={lab.slug} mode={mode} vulnerableEnabled={vulnerableEnabled} />
          <p className="mode-hint">
            {vulnerableEnabled
              ? 'Vulnerable mode runs the insecure handler. Swap to secure to repeat the test.'
              : 'Vulnerable mode is disabled by the API. The safe default is secure.'}
          </p>
        </div>
      </header>

      {modeWasForced ? (
        <div className="alert alert-warning">
          <strong>Vulnerable mode is disabled, so secure mode is shown.</strong>
          <span>
            Enable it only for local experiments: set <code>ALLOW_VULNERABLE_LABS=true</code> in
            <code> server/.env</code> and restart the API.
          </span>
        </div>
      ) : null}

      {!apiOnline ? (
        <div className="alert alert-danger">
          <strong>The API is offline.</strong>
          <span>{meta.error?.message}</span>
          <span className="alert-fine">
            The lesson text still reads; hands-on requests need the API because results are never
            simulated. Start it in <code>server/</code> to run the real endpoints.
          </span>
        </div>
      ) : null}

      {apiOnline && !progressAvailable ? (
        <div className="alert alert-warning compact-alert">
          <strong>MySQL is unavailable.</strong>
          <span>
            Hands-on requests need MySQL because results are never simulated. Start the lab database
            with <code>database/start-lab-db.cmd</code>, then retry.
          </span>
        </div>
      ) : null}

      {slug === 'sqli' ? (
        <div className="alert alert-info">
          <strong>This lab is the playground&apos;s real sign-in feature.</strong>
          <span>
            Open <Link href="/login">/login</Link> to attack the actual login page. A successful
            injection creates a real session for the matched MySQL account, which you can then see
            on <Link href="/dashboard">/dashboard</Link>.
          </span>
        </div>
      ) : null}

      {slug === 'authorization' ? (
        <div className="alert alert-info">
          <strong>The playground app now has the same control.</strong>
          <span>
            <Link href="/admin/users">/admin/users</Link> re-reads your role from MySQL on every
            request, and <Link href="/profile">/profile</Link> binds updates to your session id. This
            lab isolates the ownership check with its own demo table.
          </span>
        </div>
      ) : null}

      {studio ? (
        <>
          <LabStudio
            lab={lab}
            studio={studio}
            mode={mode}
            vulnerableEnabled={vulnerableEnabled}
            apiOnline={apiOnline}
            serverCompleted={completed}
            progressAvailable={progressAvailable}
          />
          {pager}
        </>
      ) : (
        <>
          <nav className="lab-toc" aria-label="Lab sections">
            {SECTION_LINKS.map(([id, title], index) => (
              <a key={id} href={`#${id}`}>
                <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                {title}
              </a>
            ))}
          </nav>

          <div className="lab-layout">
            <div className="lab-sections">
              <Panel id="overview" number="01" title="Vulnerability overview">
                <p className="prose-lead">{lab.overview.en}</p>
                <p className="burmese-note" lang="my">{lab.overview.my}</p>
                <h3 className="sub-heading">What you will learn</h3>
                <ul className="plain-list">
                  {lab.learn.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </Panel>

              <Panel
                id="technical"
                number="02"
                title="Technical explanation"
                aside={<Badge tone="muted">{lab.phase}</Badge>}
              >
                <p>
                  The full walkthrough for this lab — request and response examples, diagrams, and the
                  exact vulnerable query — is added in {lab.phase}. This page already fixes the lesson
                  structure so the explanation lands in one place.
                </p>
                <div className="pending-box">
                  <span className="pending-label">Technical write-up</span>
                  <p>
                    It will trace the input from the browser to the handler, show what the database or
                    browser receives, and connect the behaviour to the root cause below.
                  </p>
                </div>
              </Panel>

              <Panel id="how-it-works" number="03" title="How it works">
                <ol className="flow-steps">
                  {lab.flow.map((step, index) => (
                    <li key={step}>
                      <span className="flow-num" aria-hidden="true">{index + 1}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </Panel>

              <Panel
                id="vulnerable-code"
                number="04"
                title="Vulnerable code example"
                aside={<Badge tone="danger">Vulnerable</Badge>}
              >
                <div className="pending-box pending-danger">
                  <span className="pending-label">Added in {lab.phase}</span>
                  <p>
                    The annotated insecure implementation appears here, labelled with the exact endpoint
                    it runs. The code is intentionally wrong; never copy it into another project.
                  </p>
                </div>
              </Panel>

              <Panel
                id="hands-on"
                number="05"
                title="Hands-on testing area"
                aside={<Badge tone={mode === 'vulnerable' ? 'danger' : 'ok'}>{mode} mode</Badge>}
              >
                <div className="test-preview">
                  <div className="test-preview-head">
                    <span className="live-dot" data-on={apiOnline ? 'true' : 'false'} aria-hidden="true" />
                    <strong>{apiOnline ? 'API reachable' : 'API offline'}</strong>
                    <span className="test-preview-sub">Interactive panel wired in {lab.phase}</span>
                  </div>
                  <p>The lesson will send this request from the browser:</p>
                  <code className="endpoint-code">{endpointDisplay}</code>
                  <p className="fine-print">
                    Payload presets, request preview, and the response viewer arrive with the lab. The
                    API guard already enforces loopback-only access and the vulnerable-mode flag.
                  </p>
                </div>
              </Panel>

              <Panel id="expected-result" number="06" title="Expected testing result">
                <div className="result-grid">
                  <div className="result-card result-vulnerable">
                    <span className="result-label">Vulnerable mode</span>
                    <p>{lab.expected.vulnerable}</p>
                  </div>
                  <div className="result-card result-secure">
                    <span className="result-label">Secure mode</span>
                    <p>{lab.expected.secure}</p>
                  </div>
                </div>
                <p className="fine-print">
                  You will repeat the same input in both modes. The difference is the lesson.
                </p>
              </Panel>

              <Panel id="why" number="07" title="Why it happens">
                <div className="callout callout-danger">
                  <strong>Root cause</strong>
                  <p>{lab.rootCause}</p>
                </div>
                <p>
                  Vulnerabilities rarely come from a single careless line. They come from a missing
                  check, a trusted assumption, or a default that was never revisited. In this lab the
                  assumption is that the client, the input, or the object id can be trusted.
                </p>
              </Panel>

              <Panel
                id="secure-code"
                number="08"
                title="Secure code example"
                aside={<Badge tone="ok">Secure</Badge>}
              >
                <div className="pending-box pending-safe">
                  <span className="pending-label">Added in {lab.phase}</span>
                  <p>
                    The corrected implementation appears here with annotations. The fix checklist below
                    is the summary it will demonstrate.
                  </p>
                </div>
              </Panel>

              <Panel id="fix" number="09" title="How to fix it">
                <ul className="fix-list">
                  {lab.fixes.map((fix) => (
                    <li key={fix}>
                      <span className="check" aria-hidden="true">✓</span>
                      <span>{fix}</span>
                    </li>
                  ))}
                </ul>
              </Panel>

              <Panel
                id="knowledge-check"
                number="10"
                title="Knowledge check"
                aside={<Badge tone="muted">Locked</Badge>}
              >
                <div className="quiz-locked">
                  <span className="lock-mark" aria-hidden="true">LOCKED</span>
                  <p>
                    The interactive studio — including the assessment — arrives in {lab.phase}. Passing
                    it marks this lab complete in MySQL and updates the dashboard.
                  </p>
                </div>
              </Panel>

              {pager}
            </div>

            <aside className="lab-aside">
              <div className="panel aside-card">
                <h3>Lab facts</h3>
                <dl className="fact-list">
                  <div>
                    <dt>Category</dt>
                    <dd>{lab.category}</dd>
                  </div>
                  <div>
                    <dt>Difficulty</dt>
                    <dd>{lab.difficulty}</dd>
                  </div>
                  <div>
                    <dt>Full lesson</dt>
                    <dd>{lab.phase}</dd>
                  </div>
                  <div>
                    <dt>Status</dt>
                    <dd>
                      {progressAvailable
                        ? completed
                          ? 'Completed'
                          : 'Not started'
                        : 'Progress unavailable'}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="panel aside-card">
                <h3>Current request</h3>
                <p className="mini-label">Mode</p>
                <p className={`mode-readout mode-readout-${mode}`}>{mode}</p>
                <p className="mini-label">Endpoint</p>
                <code className="endpoint-code">{endpointDisplay}</code>
                <Link href="/learn/mysql" className="text-link">
                  Why prepared statements matter →
                </Link>
              </div>

              {lab.safetyNote ? (
                <div className="aside-note">
                  <strong>Safety</strong>
                  <p>{lab.safetyNote}</p>
                </div>
              ) : null}

              <div className="aside-note aside-note-muted">
                <strong>Local only</strong>
                <p>Dummy accounts and test data. Never expose this app to a network.</p>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
}
