import { Router } from 'express';
import { pool } from '../../db/pool.js';
import { requireSession } from '../../middleware/session.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { databaseUnavailable, isConnectionError } from '../../utils/dbErrors.js';
import { HttpError } from '../../utils/errors.js';
import {
  readAccountId,
  readDisplayName,
  readRole,
  shapeAccount,
} from './account/validation.js';

export const adminRouter = Router();

const ACCOUNT_COLUMNS = 'id, username, role, display_name, created_at';

/**
 * Re-read the caller's role from MySQL instead of trusting the session snapshot.
 * A role change therefore takes effect on the next request, not only at login.
 */
async function loadAdminActor(req) {
  const [rows] = await pool.execute(
    'SELECT id, role FROM lab01_users WHERE id = ? LIMIT 1',
    [req.session.user.id]
  );

  const actor = rows[0];

  if (!actor) {
    throw new HttpError(401, 'SESSION_STALE', 'The account for this session no longer exists.');
  }

  if (actor.role !== 'admin') {
    throw new HttpError(403, 'ADMIN_REQUIRED', 'Only an administrator can manage accounts.');
  }

  return actor;
}

function translateError(error, fallbackCode, fallbackMessage) {
  if (error instanceof HttpError) return error;
  if (isConnectionError(error)) return databaseUnavailable(error);

  console.error('[account] admin operation failed', error.code ?? error.message);
  return new HttpError(500, fallbackCode, fallbackMessage);
}

/**
 * GET /api/app/admin/users
 *
 * Lists every playground account. Passwords are never selected. The route is a
 * real feature target: reaching it after a SQL-injection login is the impact.
 */
adminRouter.get(
  '/admin/users',
  requireSession,
  asyncHandler(async (req, res) => {
    res.set('Cache-Control', 'no-store');

    try {
      const actor = await loadAdminActor(req);
      const [rows] = await pool.execute(
        `SELECT ${ACCOUNT_COLUMNS} FROM lab01_users ORDER BY id`
      );

      return res.json({
        ok: true,
        data: {
          actor: { id: actor.id, role: actor.role },
          users: rows.map(shapeAccount),
        },
      });
    } catch (error) {
      throw translateError(error, 'ACCOUNT_LIST_FAILED', 'Could not read the account list.');
    }
  })
);

/**
 * POST /api/app/admin/users/:id/update
 *
 * Updates display_name and/or role for one account. Values are bound with
 * placeholders; column names come from fixed constants, never from the body.
 * An admin cannot change their own role, which avoids locking the last admin out.
 */
adminRouter.post(
  '/admin/users/:id/update',
  requireSession,
  asyncHandler(async (req, res) => {
    res.set('Cache-Control', 'no-store');

    try {
      const actor = await loadAdminActor(req);
      const userId = readAccountId(req.params.id);
      const displayName = readDisplayName(req.body, { required: false });
      const role = readRole(req.body, { required: false });

      if (displayName === undefined && role === undefined) {
        throw new HttpError(
          400,
          'VALIDATION_FAILED',
          'Send at least one field to update: displayName or role.'
        );
      }

      if (userId === actor.id && role !== undefined) {
        throw new HttpError(
          400,
          'SELF_ROLE_CHANGE',
          'You cannot change your own role from this screen. Ask another administrator.'
        );
      }

      const sets = [];
      const params = [];

      if (displayName !== undefined) {
        sets.push('display_name = ?');
        params.push(displayName);
      }

      if (role !== undefined) {
        sets.push('role = ?');
        params.push(role);
      }

      params.push(userId);

      await pool.execute(`UPDATE lab01_users SET ${sets.join(', ')} WHERE id = ?`, params);

      const [rows] = await pool.execute(
        `SELECT ${ACCOUNT_COLUMNS} FROM lab01_users WHERE id = ? LIMIT 1`,
        [userId]
      );

      if (!rows[0]) {
        throw new HttpError(404, 'ACCOUNT_NOT_FOUND', 'That account id does not exist.');
      }

      return res.json({
        ok: true,
        data: {
          user: shapeAccount(rows[0]),
          updatedFields: [displayName !== undefined ? 'displayName' : null, role !== undefined ? 'role' : null].filter(Boolean),
        },
      });
    } catch (error) {
      throw translateError(error, 'ACCOUNT_UPDATE_FAILED', 'Could not update that account.');
    }
  })
);
