'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { postAppApi } from '@/lib/appApi';

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' });
}

function UserRow({ user, actorId }) {
  const router = useRouter();
  const isSelf = user.id === actorId;
  const [displayName, setDisplayName] = useState(user.displayName);
  const [role, setRole] = useState(user.role);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const dirty = displayName !== user.displayName || (!isSelf && role !== user.role);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setResult(null);

    const body = { displayName };
    if (!isSelf && role !== user.role) body.role = role;

    const response = await postAppApi(`/admin/users/${user.id}/update`, body);
    setResult(response);
    setBusy(false);

    if (response.ok) router.refresh();
  }

  return (
    <>
      <tr>
        <td>{user.id}</td>
        <td>
          <code>{user.username}</code>
          {isSelf ? <span className="account-self-tag">you</span> : null}
        </td>
        <td>
          <input
            className="table-input"
            type="text"
            value={displayName}
            maxLength={100}
            onChange={(event) => setDisplayName(event.target.value)}
            aria-label={`Display name for ${user.username}`}
          />
        </td>
        <td>
          <select
            className="table-select"
            value={role}
            onChange={(event) => setRole(event.target.value)}
            disabled={isSelf}
            title={isSelf ? 'You cannot change your own role.' : undefined}
            aria-label={`Role for ${user.username}`}
          >
            <option value="student">student</option>
            <option value="teacher">teacher</option>
            <option value="admin">admin</option>
          </select>
        </td>
        <td>{formatDate(user.createdAt)}</td>
        <td>
          <button
            type="button"
            className="button button-primary button-small"
            onClick={save}
            disabled={busy || !dirty}
          >
            {busy ? 'Saving…' : 'Save'}
          </button>
        </td>
      </tr>
      {result ? (
        <tr className="account-result-row">
          <td colSpan={6}>
            <div className={`account-result ${result.ok ? 'is-ok' : 'is-bad'}`.trim()}>
              <strong>
                {result.ok ? 'Saved' : result.error?.code ?? 'UPDATE_FAILED'}
              </strong>
              <span>
                {result.ok
                  ? `HTTP ${result.status} · ${result.data.user.displayName} (${result.data.user.role})`
                  : result.error?.message}
              </span>
              <code>{JSON.stringify(result.raw)}</code>
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}

export default function UsersTable({ users, actorId }) {
  return (
    <div className="table-wrap">
      <table className="data-table account-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Username</th>
            <th>Display name</th>
            <th>Role</th>
            <th>Created</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <UserRow key={user.id} user={user} actorId={actorId} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
