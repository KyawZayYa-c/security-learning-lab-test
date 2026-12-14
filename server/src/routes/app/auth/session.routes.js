import { Router } from 'express';
import { destroySession, sessionSummary } from '../../../services/sessionStore.js';
import {
  clearedSessionCookieOptions,
  SESSION_COOKIE,
} from '../../../utils/cookies.js';

export const sessionRouter = Router();

/** GET /api/app/auth/session — 200 with authenticated:false when signed out. */
sessionRouter.get('/session', (req, res) => {
  res.set('Cache-Control', 'no-store');

  if (!req.session) {
    return res.json({
      ok: true,
      data: { authenticated: false, user: null, session: null },
    });
  }

  return res.json({
    ok: true,
    data: {
      authenticated: true,
      user: req.session.user,
      session: sessionSummary(req.session),
    },
  });
});

/** POST /api/app/auth/logout — destroys the server-side session and clears the cookie. */
sessionRouter.post('/logout', (req, res) => {
  res.set('Cache-Control', 'no-store');
  destroySession(req.sessionId);
  res.clearCookie(SESSION_COOKIE, clearedSessionCookieOptions());
  res.json({ ok: true, data: { signedOut: true } });
});
