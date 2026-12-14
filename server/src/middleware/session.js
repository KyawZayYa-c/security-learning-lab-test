import { getSession } from '../services/sessionStore.js';
import { readCookie, SESSION_COOKIE } from '../utils/cookies.js';
import { HttpError } from '../utils/errors.js';

/**
 * Attach the server-side session (if any) to the request.
 * A missing or expired cookie is not an error here; protected routes decide.
 */
export function attachSession(req, res, next) {
  const sessionId = readCookie(req, SESSION_COOKIE);
  req.sessionId = sessionId;
  req.session = getSession(sessionId);
  next();
}

export function requireSession(req, res, next) {
  if (!req.session) {
    return next(new HttpError(401, 'AUTH_REQUIRED', 'Sign in to the playground first.'));
  }
  return next();
}
