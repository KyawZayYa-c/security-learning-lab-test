/**
 * Client helper for the playground's own account routes.
 *
 * The browser calls /app-api/* on its own origin; Next.js rewrites that to the
 * loopback API. Same-origin means the HttpOnly session cookie is sent without
 * enabling cross-origin credentials.
 */
export async function postAppApi(path, body = {}) {
  try {
    const response = await fetch(`/app-api${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(8000),
    });

    const payload = await response.json().catch(() => null);

    return {
      ok: response.ok && payload?.ok === true,
      status: response.status,
      data: payload?.data ?? null,
      error: payload?.error ?? null,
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
            ? 'The playground API did not respond.'
            : 'Cannot reach the playground API. Start it with: cd server && npm run dev',
      },
    };
  }
}
