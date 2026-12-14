import { Router } from 'express';
import { pool } from '../../../db/pool.js';
import { labLimiter } from '../../../middleware/rateLimit.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { databaseUnavailable } from '../../../utils/dbErrors.js';
import { buildSecureLoginQuery, readLoginInput, shapeUser } from './service.js';

export const sqliSecureRouter = Router();

/**
 * POST /api/labs/01-sqli/secure/login
 *
 * Same feature, fixed:
 *   - a static SQL template with ? placeholders;
 *   - the username and password travel as separate bound values;
 *   - a payload such as ' OR '1'='1' -- is compared literally.
 */
sqliSecureRouter.post(
  '/login',
  labLimiter,
  asyncHandler(async (req, res) => {
    const { username, password } = readLoginInput(req.body);
    const { sql, params } = buildSecureLoginQuery(username, password);

    try {
      const [rows] = await pool.execute(sql, params);
      const user = shapeUser(rows[0]);

      res.json({
        ok: true,
        data: {
          authenticated: Boolean(user),
          user,
          matchedRows: rows.length,
        },
        teaching: {
          mode: 'secure',
          queryTemplate: sql,
          params: [username, '[password bound separately]'],
          note: user
            ? 'The exact demo credentials matched. An injected string would still be treated as a username.'
            : 'No row matched. The payload stayed data instead of becoming SQL syntax.',
          reminder: 'Parameter binding fixes injection. Password hashing is a separate control (Lab 07).',
        },
      });
    } catch (error) {
      throw databaseUnavailable(error);
    }
  })
);
