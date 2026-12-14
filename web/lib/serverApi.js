const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://127.0.0.1:4000').replace(
  /\/$/,
  ''
);

/**
 * Server-side GET that forwards the browser's playground session cookie to the
 * loopback API. Used by the dashboard so it can render the real account row.
 */
export async function apiGetWithCookie(path, cookie, { timeoutMs = 2500 } = {}) {
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        ...(cookie ? { Cookie: cookie } : {}),
      },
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
    return {
      ok: false,
      status: 0,
      data: null,
      error: {
        code: 'API_OFFLINE',
        message: `Cannot reach the API at ${API_BASE}. Start it with: cd server && npm run dev`,
      },
    };
  }
}
