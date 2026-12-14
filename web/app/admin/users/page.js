import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import UsersTable from '@/components/account/UsersTable';
import { SESSION_COOKIE } from '@/lib/sessionCookie';
import { apiGetWithCookie } from '@/lib/serverApi';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Manage users',
};

export default async function AdminUsersPage() {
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
          <p className="eyebrow">Administration</p>
          <h1>The account list cannot be loaded.</h1>
          <p className="lede">
            The API could not read the signed-in account, so this page will not show an invented list.
          </p>
        </section>
        <div className="alert alert-danger">
          <strong>{me.error?.code ?? 'API_OFFLINE'}</strong>
          <span>{me.error?.message ?? 'The API did not respond.'}</span>
        </div>
        <Link href="/dashboard" className="button button-ghost">Back to dashboard</Link>
      </div>
    );
  }

  const user = me.data.user;

  if (user.role !== 'admin') {
    return (
      <div className="page">
        <section className="playground-auth-hero">
          <p className="eyebrow">Administration</p>
          <h1>This page needs the admin role.</h1>
          <p className="lede">
            You are signed in as <code>{user.username}</code> ({user.role}). The API would answer{' '}
            <code>403 ADMIN_REQUIRED</code> for the account list; this page simply explains that before
            showing an empty table.
          </p>
        </section>
        <div className="alert alert-warning">
          <strong>Backend authorization, not a hidden button.</strong>
          <span>
            The real check is in <code>GET /api/app/admin/users</code>. Hiding the navigation link
            would not protect the data.
          </span>
        </div>
        <div className="playground-dash-actions">
          <Link href="/dashboard" className="button button-ghost">Back to dashboard</Link>
          <Link href="/profile" className="button button-ghost">Edit my profile</Link>
        </div>
      </div>
    );
  }

  const list = await apiGetWithCookie('/api/app/admin/users', cookie);

  if (!list.ok) {
    const forbidden = list.status === 403;
    return (
      <div className="page">
        <section className="playground-auth-hero">
          <p className="eyebrow">Administration</p>
          <h1>The account list was refused.</h1>
          <p className="lede">
            The page read your role as admin, but the API still rejected the request. The backend is
            the final authority.
          </p>
        </section>
        <div className={`alert ${forbidden ? 'alert-warning' : 'alert-danger'}`.trim()}>
          <strong>{list.error?.code ?? 'API_OFFLINE'}</strong>
          <span>{list.error?.message ?? 'The API did not respond.'}</span>
        </div>
        <Link href="/dashboard" className="button button-ghost">Back to dashboard</Link>
      </div>
    );
  }

  const users = list.data.users;

  return (
    <div className="page">
      <section className="playground-auth-hero">
        <p className="eyebrow">Administration</p>
        <h1>Manage playground accounts.</h1>
        <p className="lede">
          These are the four dummy accounts in <code>lab01_users</code>. Every save runs a real MySQL
          update through <code>POST /api/app/admin/users/:id/update</code>. The API re-reads your role
          from the database on each request, so this page is not the security boundary.
        </p>
      </section>

      <div className="alert alert-info">
        <strong>Signed in as {user.displayName} ({user.role}).</strong>
        <span>
          Reached through a vulnerable login? Then this list is the impact of that bypass: a forged
          session now holds real account-management power.
        </span>
      </div>

      <section className="panel">
        <div className="playground-dash-head">
          <div>
            <span className="mini-label">lab01_users</span>
            <h2>{users.length} accounts</h2>
          </div>
          <span className="role-chip">admin only</span>
        </div>

        <UsersTable users={users} actorId={list.data.actor.id} />

        <p className="auth-side-note">
          Passwords are never selected by this endpoint. The seeded plaintext passwords stay in the
          Lab 07 lesson.
        </p>

        <div className="playground-dash-actions">
          <Link href="/dashboard" className="button button-ghost">Back to dashboard</Link>
          <Link href="/profile" className="button button-ghost">Edit my profile</Link>
        </div>
      </section>
    </div>
  );
}
