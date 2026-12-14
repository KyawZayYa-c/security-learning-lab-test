import { Router } from 'express';
import { pool } from '../../../db/pool.js';
import { vulnerableGuard } from '../../../middleware/localOnly.js';
import { vulnerableLimiter } from '../../../middleware/rateLimit.js';
import { createSession, sessionSummary } from '../../../services/sessionStore.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { SESSION_COOKIE, sessionCookieOptions } from '../../../utils/cookies.js';
import { databaseUnavailable, isConnectionError } from '../../../utils/dbErrors.js';
import { HttpError } from '../../../utils/errors.js';
import {
  buildVulnerableLoginQuery,
  readLoginInput,
  shapeUser,
} from '../../labs/01-sqli/service.js';

export const vulnerableAuthRouter = Router();

/**
 * POST /api/app/auth/vulnerable/login
 *
 * The playground's real login feature, intentionally broken:
 *   - username and password are concatenated into the SQL string;
 *   - pool.query() runs the assembled text;
 *   - any returned row creates a real session for that account.
 *
 * A payload such as `admin' -- ` therefore logs the attacker in as admin.
 * This route only runs on loopback, only with ALLOW_VULNERABLE_LABS=true.
 */
vulnerableAuthRouter.post(
  '/login',
  vulnerableLimiter,
  vulnerableGuard,
  asyncHandler(async (req, res) => {
    const { username, password } = readLoginInput(req.body);
    const { sql } = buildVulnerableLoginQuery(username, password);

    res.set('Cache-Control', 'no-store');

    try {
      const [rows] = await pool.query(sql);
      const user = shapeUser(rows[0]);

      if (!user) {
        return res.status(401).json({
          ok: false,
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid username or password.',
            details: { executedQuery: sql, matchedRows: rows.length },
          },
          teaching: {
            mode: 'vulnerable',
            executedQuery: sql,
            note: 'No row came back. Change the input so the WHERE clause matches a row.',
          },
        });
      }

      const session = createSession(user, 'vulnerable');
      res.cookie(SESSION_COOKIE, session.id, sessionCookieOptions());

      return res.json({
        ok: true,
        data: {
          authenticated: true,
          user,
          session: sessionSummary(session),
        },
        teaching: {
          mode: 'vulnerable',
          executedQuery: sql,
          note: 'A row matched and a real session was created. The password check may have been bypassed by the input.',
        },
      });
    } catch (error) {
      if (isConnectionError(error)) throw databaseUnavailable(error);

      // A broken assembled query is a teaching outcome on this route, not a crash.
      throw new HttpError(
        500,
        'QUERY_ERROR',
        'The vulnerable login handler crashed while running the assembled SQL.',
        {
          databaseCode: error.code ?? 'QUERY_ERROR',
          mysqlMessage: error.sqlMessage ?? error.message,
          executedQuery: sql,
        }
      );
    }
  })
);
