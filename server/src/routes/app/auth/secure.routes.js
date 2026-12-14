import { Router } from 'express';
import { pool } from '../../../db/pool.js';
import { labLimiter } from '../../../middleware/rateLimit.js';
import { createSession, sessionSummary } from '../../../services/sessionStore.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { SESSION_COOKIE, sessionCookieOptions } from '../../../utils/cookies.js';
import { databaseUnavailable, isConnectionError } from '../../../utils/dbErrors.js';
import { HttpError } from '../../../utils/errors.js';
import { buildSecureLoginQuery, readLoginInput, shapeUser } from '../../labs/01-sqli/service.js';

export const secureAuthRouter = Router();

/**
 * POST /api/app/auth/secure/login
 *
 * The fixed login feature:
 *   - fixed SQL template with ? placeholders;
 *   - username and password are bound separately;
 *   - failures return one generic message, so the endpoint does not reveal
 *     whether a username exists.
 */
secureAuthRouter.post(
  '/login',
  labLimiter,
  asyncHandler(async (req, res) => {
    const { username, password } = readLoginInput(req.body);
    const { sql, params } = buildSecureLoginQuery(username, password);

    res.set('Cache-Control', 'no-store');

    try {
      const [rows] = await pool.execute(sql, params);
      const user = shapeUser(rows[0]);

      if (!user) {
        return res.status(401).json({
          ok: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid username or password.',
          },
        });
      }

      const session = createSession(user, 'secure');
      res.cookie(SESSION_COOKIE, session.id, sessionCookieOptions());

      return res.json({
        ok: true,
        data: {
          authenticated: true,
          user,
          session: sessionSummary(session),
        },
      });
    } catch (error) {
      if (isConnectionError(error)) throw databaseUnavailable(error);

      console.error('[auth] secure login failed', error.code ?? error.message);
      throw new HttpError(500, 'LOGIN_FAILED', 'The login service could not complete the request.');
    }
  })
);
