import { env } from '../config/env.js';

export const SESSION_COOKIE = 'playground_session';

/**
 * Read one cookie without adding cookie-parser.
 * The API only needs its own session cookie, so a tiny parser is enough.
 */
export function readCookie(req, name) {
  const header = req.headers?.cookie;
  if (!header) return null;

  for (const part of header.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;

    const key = part.slice(0, index).trim();
    if (key !== name) continue;

    try {
      return decodeURIComponent(part.slice(index + 1).trim());
    } catch {
      return part.slice(index + 1).trim();
    }
  }

  return null;
}

/**
 * Cookie flags for a loopback HTTP dev app:
 *  - HttpOnly: JavaScript cannot read the session id (XSS defence);
 *  - SameSite=Lax: the session travels with same-site navigation only;
 *  - Secure is false because this lab runs on http://127.0.0.1, not HTTPS.
 * The browser reaches the API through the Next.js /app-api proxy, so the cookie
 * is first-party and works on both localhost and 127.0.0.1.
 */
export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    path: '/',
    maxAge: env.sessionTtlMinutes * 60 * 1000,
  };
}

export function clearedSessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    path: '/',
  };
}
