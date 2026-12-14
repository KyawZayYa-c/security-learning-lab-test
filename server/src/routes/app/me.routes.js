import { Router } from 'express';
import { pool } from '../../db/pool.js';
import { requireSession } from '../../middleware/session.js';
import { destroySession, sessionSummary } from '../../services/sessionStore.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { clearedSessionCookieOptions, SESSION_COOKIE } from '../../utils/cookies.js';
import { databaseUnavailable, isConnectionError } from '../../utils/dbErrors.js';
import { HttpError } from '../../utils/errors.js';

export const meRouter = Router();

/**
 * GET /api/app/me
 *
 * Reads the signed-in account from MySQL, not from the session snapshot.
 * The dashboard uses this to show that the session really maps to a database row.
 * password_plain is never selected: this endpoint is about identity, not the
 * unencrypted-data lesson (Lab 07).
 */
meRouter.get(
  '/me',
  requireSession,
  asyncHandler(async (req, res) => {
    res.set('Cache-Control', 'no-store');

    try {
      const [rows] = await pool.execute(
        'SELECT id, username, role, display_name, created_at FROM lab01_users WHERE id = ? LIMIT 1',
        [req.session.user.id]
      );
      const row = rows[0];

      if (!row) {
        destroySession(req.sessionId);
        res.clearCookie(SESSION_COOKIE, clearedSessionCookieOptions());
        throw new HttpError(401, 'SESSION_STALE', 'The account for this session no longer exists.');
      }

      return res.json({
        ok: true,
        data: {
          user: {
            id: row.id,
            username: row.username,
            role: row.role,
            displayName: row.display_name,
            createdAt: row.created_at,
          },
          session: sessionSummary(req.session),
        },
      });
    } catch (error) {
      if (error instanceof HttpError) throw error;
      if (isConnectionError(error)) throw databaseUnavailable(error);

      console.error('[auth] account read failed', error.code ?? error.message);
      throw new HttpError(500, 'ACCOUNT_READ_FAILED', 'Could not read the account record.');
    }
  })
);
