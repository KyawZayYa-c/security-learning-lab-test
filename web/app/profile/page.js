import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import ProfileForm from '@/components/account/ProfileForm';
import { SESSION_COOKIE } from '@/lib/sessionCookie';
import { apiGetWithCookie } from '@/lib/serverApi';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'My profile',
};

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

export default async function ProfilePage() {
  const cookieStore = await cookies();
  const sessionId = cookieStore.get(SESSION_COOKIE)?.value;
  if (!sessionId) redirect('/login');

  const cookie = `${SESSION_COOKIE}=${sessionId}`;
  const me = await apiGetWithCookie('/api/app/me', cookie);

  if (me.status === 401) redirect('/login');

  if (!me.ok) {
    return (
      <div className="page">
        <section className="playground-auth-hero">
          <p className="eyebrow">Account management</p>
          <h1>Your profile cannot be loaded.</h1>
          <p className="lede">
            The browser has a session cookie, but the API could not read the account row. This page
            will not display a guessed profile.
          </p>
        </section>
        <div className="alert alert-danger">
          <strong>{me.error?.code ?? 'API_OFFLINE'}</strong>
          <span>{me.error?.message ?? 'The API did not respond.'}</span>
          <span className="alert-fine">
            Start the isolated database and the API, then reload this page.
          </span>
        </div>
        <Link href="/dashboard" className="button button-ghost">Back to dashboard</Link>
      </div>
    );
  }

  const user = me.data.user;

  return (
    <div className="page">
      <section className="playground-auth-hero">
        <p className="eyebrow">Account management</p>
        <h1>Edit your profile.</h1>
        <p className="lede">
          This form updates the real <code>lab01_users</code> row through the Express API. Your role is
          not editable here, and you cannot choose which account to change: the API takes the id from
          your server-side session.
        </p>
      </section>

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
              <dt>Created</dt>
              <dd>{formatDate(user.createdAt)}</dd>
            </div>
          </dl>

          <ProfileForm user={user} />
        </section>

        <section className="panel playground-dash-card">
          <span className="mini-label">Why the update is safe</span>
          <h2>Ownership is checked by the server.</h2>
          <p>
            The request body can only carry a display name. The SQL statement is{' '}
            <code>UPDATE lab01_users SET display_name = ? WHERE id = ?</code>, and the second value is
            the session user id. Changing the body cannot point the update at another row.
          </p>
          <p className="auth-side-note">
            Role changes are a separate admin route that re-reads the caller&apos;s role from MySQL on
            every request.
          </p>
          <div className="playground-dash-actions">
            <Link href="/dashboard" className="button button-ghost">Back to dashboard</Link>
            {user.role === 'admin' ? (
              <Link href="/admin/users" className="button button-primary">Manage users</Link>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
