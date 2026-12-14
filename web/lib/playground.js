/**
 * Client-side calls for the Security Testing Playground.
 *
 * They use a relative /app-api path. Next.js rewrites that to the loopback
 * Express API, so the session cookie is first-party and no CORS credentials
 * are needed. Never throws: the form renders an honest error state.
 */
const BASE = '/app-api';

async function call(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  try {
    const response = await fetch(`${BASE}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    const payload = await response.json().catch(() => null);

    return {
      ok: response.ok && payload?.ok === true,
      status: response.status,
      data: payload?.data ?? null,
      error: payload?.error ?? null,
      teaching: payload?.teaching ?? null,
      raw: payload,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      data: null,
      error: {
        code: 'API_OFFLINE',
        message:
          error?.name === 'TimeoutError'
            ? 'The playground API did not respond in time.'
            : 'Cannot reach the playground API. Start MySQL and the API, then retry.',
      },
      teaching: null,
      raw: null,
    };
  }
}

export function login(mode, username, password) {
  return call(`/auth/${mode}/login`, { method: 'POST', body: { username, password } });
}

export function getSession() {
  return call('/auth/session');
}

export function logout() {
  return call('/auth/logout', { method: 'POST' });
}

export function getMe() {
  return call('/me');
}
