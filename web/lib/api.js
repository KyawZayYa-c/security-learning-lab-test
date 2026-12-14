const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:4000').replace(
  /\/$/,
  ''
);

function offlineError(error) {
  return {
    ok: false,
    status: 0,
    data: null,
    error: {
      code: 'API_OFFLINE',
      message:
        error?.name === 'TimeoutError'
          ? `The API did not respond at ${API_BASE}.`
          : `Cannot reach the API at ${API_BASE}. Start it with: cd server && npm run dev`,
    },
  };
}

/**
 * GET helper used by server components and, later, client panels.
 * Never throws: callers get a result object and can render an honest state.
 */
export async function apiGet(path, { timeoutMs = 2500 } = {}) {
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(timeoutMs),
    });

    const payload = await response.json().catch(() => null);

    return {
      ok: response.ok && payload?.ok === true,
      status: response.status,
      data: payload?.data ?? null,
      error: payload?.error ?? null,
    };
  } catch (error) {
    return offlineError(error);
  }
}

/** POST helper for client components (reset progress, later lab panels). */
export async function apiPost(path, body = {}) {
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });

    const payload = await response.json().catch(() => null);

    return {
      ok: response.ok && payload?.ok === true,
      status: response.status,
      data: payload?.data ?? null,
      error: payload?.error ?? null,
    };
  } catch (error) {
    return offlineError(error);
  }
}
