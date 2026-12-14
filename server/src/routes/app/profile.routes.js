import { Router } from 'express';
import { pool } from '../../db/pool.js';
import { requireSession } from '../../middleware/session.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { databaseUnavailable, isConnectionError } from '../../utils/dbErrors.js';
import { HttpError } from '../../utils/errors.js';
import { readDisplayName, shapeAccount } from './account/validation.js';

export const profileRouter = Router();

const ACCOUNT_COLUMNS = 'id, username, role, display_name, created_at';

/**
 * GET /api/app/profile
 *
 * Returns the signed-in account. The id comes from the server-side session,
 * never from the query string, so a learner cannot ask for someone else's row.
 */
profileRouter.get(
  '/profile',
  requireSession,
  asyncHandler(async (req, res) => {
    res.set('Cache-Control', 'no-store');

    try {
      const [rows] = await pool.execute(
        `SELECT ${ACCOUNT_COLUMNS} FROM lab01_users WHERE id = ? LIMIT 1`,
        [req.session.user.id]
      );

      if (!rows[0]) {
        throw new HttpError(401, 'SESSION_STALE', 'The account for this session no longer exists.');
      }

      return res.json({ ok: true, data: { user: shapeAccount(rows[0]) } });
    } catch (error) {
      if (error instanceof HttpError) throw error;
      if (isConnectionError(error)) throw databaseUnavailable(error);

      console.error('[account] profile read failed', error.code ?? error.message);
      throw new HttpError(500, 'PROFILE_READ_FAILED', 'Could not read your profile.');
    }
  })
);

/**
 * POST /api/app/profile/update
 *
 * Updates the display name of the signed-in account. The WHERE clause is bound
 * to the session's user id, and only display_name can be changed here. Role
 * changes belong to the admin screen, which checks the admin role in MySQL.
 */
profileRouter.post(
  '/profile/update',
  requireSession,
  asyncHandler(async (req, res) => {
    res.set('Cache-Control', 'no-store');

    const displayName = readDisplayName(req.body, { required: true });

    try {
      const [result] = await pool.execute(
        'UPDATE lab01_users SET display_name = ? WHERE id = ?',
        [displayName, req.session.user.id]
      );

      if (result.affectedRows === 0) {
        throw new HttpError(401, 'SESSION_STALE', 'The account for this session no longer exists.');
      }

      const [rows] = await pool.execute(
        `SELECT ${ACCOUNT_COLUMNS} FROM lab01_users WHERE id = ? LIMIT 1`,
        [req.session.user.id]
      );

      return res.json({
        ok: true,
        data: {
          user: shapeAccount(rows[0]),
          updatedFields: ['displayName'],
        },
      });
    } catch (error) {
      if (error instanceof HttpError) throw error;
      if (isConnectionError(error)) throw databaseUnavailable(error);

      console.error('[account] profile update failed', error.code ?? error.message);
      throw new HttpError(500, 'PROFILE_UPDATE_FAILED', 'Could not update your profile.');
    }
  })
);
