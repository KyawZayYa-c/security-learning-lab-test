import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import LoginForm from '@/components/playground/LoginForm';
import { apiGet } from '@/lib/api';
import { SESSION_COOKIE } from '@/lib/sessionCookie';
import { apiGetWithCookie } from '@/lib/serverApi';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Sign in',
  description: 'Sign in to the local Security Testing Playground with a dummy account.',
};

const DEMO_ACCOUNTS = [
  { username: 'alice', password: 'Password123!', role: 'student' },
  { username: 'bob', password: 'hunter2', role: 'student' },
  { username: 'teacher', password: 'TeachMe123!', role: 'teacher' },
  { username: 'admin', password: 'AdminPass123!', role: 'admin' },
];

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const meta = await apiGet('/api/meta');
  const apiOnline = meta.ok;
  const vulnerableEnabled = Boolean(meta.data?.vulnerableEnabled);

  const requested = params?.mode === 'vulnerable' ? 'vulnerable' : 'secure';
  const forcedToSecure = requested === 'vulnerable' && !vulnerableEnabled;
  const initialMode = forcedToSecure ? 'secure' : requested;

  const cookieStore = await cookies();
  const sessionId = cookieStore.get(SESSION_COOKIE)?.value;
  if (sessionId) {
    const session = await apiGetWithCookie(
      '/api/app/auth/session',
      `${SESSION_COOKIE}=${sessionId}`
    );
    if (session.data?.authenticated) redirect('/dashboard');
  }

  return (
    <div className="page">
      <section className="playground-auth-hero">
        <p className="eyebrow">Security Testing Playground</p>
        <h1>Sign in to the application you are testing.</h1>
        <p className="lede">
          This is a real login feature: the form calls the Express API, the API queries MySQL, and a
          successful sign-in creates a server-side session. The broken implementation sits beside the
          fixed one so you can attack the same feature twice and compare the result.
        </p>
      </section>

      {!apiOnline ? (
        <div className="alert alert-danger">
          <strong>The playground API is not reachable.</strong>
          <span>{meta.error?.message}</span>
          <span className="alert-fine">
            Start the isolated database and the API, then reload:
            <code> database\start-lab-db.cmd</code> and <code>cd server &amp;&amp; npm run dev</code>.
          </span>
        </div>
      ) : null}

      {forcedToSecure ? (
        <div className="alert alert-warning">
          <strong>Vulnerable login was locked, so this page opened in secure mode.</strong>
          <span>
            Set <code>ALLOW_VULNERABLE_LABS=true</code> in <code>server/.env</code> and restart the
            API to try the attack.
          </span>
        </div>
      ) : null}

      {apiOnline && !vulnerableEnabled ? (
        <div className="alert alert-info">
          <strong>Vulnerable mode is off (the safe default).</strong>
          <span>
            Secure sign-in works now. To attack the broken handler, enable it in{' '}
            <code>server/.env</code> and restart the API.
          </span>
        </div>
      ) : null}

      <div className="playground-auth">
        <LoginForm initialMode={initialMode} vulnerableEnabled={vulnerableEnabled} />

        <aside className="auth-side">
          <div className="panel auth-side-card">
            <h2>Dummy accounts</h2>
            <p className="auth-side-note">
              Seeded in MySQL. These are not real people and the passwords are intentionally weak.
            </p>
            <table className="auth-accounts">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Password</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {DEMO_ACCOUNTS.map((account) => (
                  <tr key={account.username}>
                    <td><code>{account.username}</code></td>
                    <td><code>{account.password}</code></td>
                    <td>{account.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="panel auth-side-card">
            <h2>What happens on success</h2>
            <ol className="auth-steps">
              <li>The API returns the matching account row.</li>
              <li>The API stores a session and sets an HttpOnly cookie.</li>
              <li>The dashboard reads the account from MySQL again through that session.</li>
            </ol>
          </div>

          <div className="panel auth-side-card">
            <h2>Two implementations</h2>
            <p className="auth-side-note">
              Vulnerable: <code>server/src/routes/app/auth/vulnerable.routes.js</code>
            </p>
            <p className="auth-side-note">
              Secure: <code>server/src/routes/app/auth/secure.routes.js</code>
            </p>
            <Link href="/labs/sqli" className="button button-ghost button-small">
              Inspect both in Lab 01
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
