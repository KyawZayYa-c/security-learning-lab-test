import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import LogoutButton from '@/components/playground/LogoutButton';
import { apiGet } from '@/lib/api';
import { SESSION_COOKIE } from '@/lib/sessionCookie';
import { apiGetWithCookie } from '@/lib/serverApi';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'My dashboard',
};

function formatExpiry(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

export default async function PlaygroundDashboardPage() {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(SESSION_COOKIE)?.value;
  if (!sessionId) redirect('/login');

  const cookie = `${SESSION_COOKIE}=${sessionId}`;
  const [meta, session] = await Promise.all([
    apiGet('/api/meta'),
    apiGetWithCookie('/api/app/auth/session', cookie),
  ]);

  if (session.status === 401) redirect('/login');
  if (!session.ok) {
    return (
      <div className="page">
        <section className="playground-auth-hero">
          <p className="eyebrow">Playground account</p>
          <h1>Cannot verify your session.</h1>
          <p className="lede">
            The browser still has a session cookie, but the API is not reachable. This page refuses to
            invent an account.
          </p>
        </section>
        <div className="alert alert-danger">
          <strong>{session.error?.code ?? 'API_OFFLINE'}</strong>
          <span>{session.error?.message ?? 'The API did not respond.'}</span>
          <span className="alert-fine">
            Start the isolated database and the API, then reload this page.
          </span>
        </div>
        <Link href="/login" className="button button-primary">Back to sign in</Link>
      </div>
    );
  }

  if (!session.data?.authenticated) redirect('/login');

  const me = await apiGetWithCookie('/api/app/me', cookie);
  if (me.status === 401) redirect('/login');

  const user = me.data?.user ?? session.data.user;
  const viaVulnerable = session.data.session?.via === 'vulnerable';
  const dbUnavailable = !me.ok;
  const vulnerableEnabled = Boolean(meta.data?.vulnerableEnabled);

  return (
    <div className="page">
      <section className="playground-auth-hero">
        <p className="eyebrow">Playground account</p>
        <h1>Welcome back, {user.displayName}.</h1>
        <p className="lede">
          This page was rendered by the Next.js server, which forwarded your HttpOnly session cookie to
          the Express API. The account below is a real row from MySQL.
        </p>
      </section>

      {viaVulnerable ? (
        <div className="alert alert-danger">
          <strong>This session was created through the vulnerable login.</strong>
          <span>
            The password check was altered by your input, and the API still created a real session for{' '}
            <code>{user.username}</code> ({user.role}). Sign out and try the secure endpoint with the
            same payload: it must reject it.
          </span>
          {user.role === 'admin' ? (
            <span className="alert-fine">
              Impact: open <Link href="/admin/users">Manage users</Link> and change a real MySQL row
              with this forged session.
            </span>
          ) : null}
        </div>
      ) : null}

      {dbUnavailable ? (
        <div className="alert alert-warning">
          <strong>The account row could not be re-read from MySQL.</strong>
          <span>{me.error?.message}</span>
          <span className="alert-fine">
            The session snapshot below is from memory; start the database to read the row again.
          </span>
        </div>
      ) : null}

      <div className="playground-dash">
        <section className="panel playground-dash-card">
          <div className="playground-dash-head">
            <div>
              <span className="mini-label">Signed-in account</span>
              <h2>{user.displayName}</h2>
            </div>
            <span className="role-chip">{user.role}</span>
          </div>

          <dl className="account-facts">
            <div>
              <dt>Username</dt>
              <dd><code>{user.username}</code></dd>
            </div>
            <div>
              <dt>Account ID</dt>
              <dd>{user.id}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>{user.role}</dd>
            </div>
            <div>
              <dt>Database timestamp</dt>
              <dd>{user.createdAt ?? '—'}</dd>
            </div>
          </dl>

          <p className="auth-side-note">
            Source: <code>lab01_users</code> row read by <code>GET /api/app/me</code>.
            {dbUnavailable ? ' (snapshot only)' : ''}
          </p>

          <div className="playground-dash-actions">
            <Link href="/profile" className="button button-ghost">Edit my profile</Link>
            {user.role === 'admin' ? (
              <Link href="/admin/users" className="button button-primary">Manage users</Link>
            ) : null}
            <LogoutButton />
            <Link href="/login" className="button button-ghost">Try another login</Link>
          </div>
        </section>

        <section className="panel playground-dash-card">
          <span className="mini-label">Session</span>
          <h2>Server-side state</h2>
          <dl className="account-facts">
            <div>
              <dt>Login path</dt>
              <dd>
                <span className={`via-chip ${viaVulnerable ? 'is-danger' : 'is-ok'}`.trim()}>
                  {viaVulnerable ? 'vulnerable' : 'secure'}
                </span>
              </dd>
            </div>
            <div>
              <dt>Expires</dt>
              <dd>{formatExpiry(session.data.session?.expiresAt)}</dd>
            </div>
            <div>
              <dt>Cookie</dt>
              <dd>HttpOnly, SameSite=Lax</dd>
            </div>
          </dl>
          <p className="auth-side-note">
            Sessions live in the API process. Restarting the API signs you out.
          </p>
        </section>

        <section className="panel playground-dash-card playground-dash-wide">
          <span className="mini-label">Next experiment</span>
          <h2>Attack the login, then fix it.</h2>
          <p>
            Open the vulnerable login and use the comment preset, or run the same request with curl.
            Then repeat it against <code>/api/app/auth/secure/login</code> and confirm the payload is
            treated as data.
          </p>
          <div className="playground-dash-actions">
            {vulnerableEnabled ? (
              <Link href="/login?mode=vulnerable" className="button button-primary">
                Open vulnerable login
              </Link>
            ) : (
              <span className="auth-side-note">
                Enable <code>ALLOW_VULNERABLE_LABS=true</code> in <code>server/.env</code> to unlock
                this button.
              </span>
            )}
            <Link href="/labs/sqli" className="button button-ghost">
              Read the SQL Injection lab
            </Link>
          </div>

          <div className="sql-echo">
            <span className="mini-label">Same test without the browser</span>
            <pre>{`curl -i -X POST http://127.0.0.1:4000/api/app/auth/secure/login \\
  -H "Content-Type: application/json" \\
  -d '{"username":"admin' -- ","password":"x"}'`}</pre>
          </div>
        </section>
      </div>
    </div>
  );
}
