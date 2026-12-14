import { Router } from 'express';
import { pool } from '../../../db/pool.js';
import { vulnerableGuard } from '../../../middleware/localOnly.js';
import { vulnerableLimiter } from '../../../middleware/rateLimit.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { databaseUnavailable } from '../../../utils/dbErrors.js';
import { HttpError } from '../../../utils/errors.js';
import { buildVulnerableLoginQuery, readLoginInput, shapeUser } from './service.js';

const CONNECTION_CODES = new Set([
  'ECONNREFUSED',
  'ETIMEDOUT',
  'PROTOCOL_CONNECTION_LOST',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
]);

export const sqliVulnerableRouter = Router();

/**
 * POST /api/labs/01-sqli/vulnerable/login
 *
 * Deliberately insecure:
 *   - input is concatenated into the SQL string;
 *   - pool.query() runs the assembled string;
 *   - any returned row is treated as a successful login.
 *
 * Protected by loopback checks + vulnerableGuard + a small rate limit.
 */
sqliVulnerableRouter.post(
  '/login',
  vulnerableLimiter,
  vulnerableGuard,
  asyncHandler(async (req, res) => {
    const { username, password } = readLoginInput(req.body);
    const { sql } = buildVulnerableLoginQuery(username, password);

    try {
      const [rows] = await pool.query(sql);
      const user = shapeUser(rows[0]);

      res.json({
        ok: true,
        data: {
          authenticated: Boolean(user),
          user,
          matchedRows: rows.length,
        },
        teaching: {
          mode: 'vulnerable',
          executedQuery: sql,
          note: user
            ? 'A row came back. The password condition may have been commented out or altered by the input.'
            : 'No row came back. Try a payload that changes the WHERE clause.',
          reminder: 'This endpoint is intentionally insecure. It runs only on loopback with dummy data.',
        },
      });
    } catch (error) {
      if (CONNECTION_CODES.has(error.code)) {
        throw databaseUnavailable(error);
      }

      // A malformed assembled query is a teaching outcome, not a server crash.
      throw new HttpError(
        400,
        'QUERY_ERROR',
        'MySQL rejected the SQL string that the vulnerable handler assembled.',
        {
          databaseCode: error.code ?? 'QUERY_ERROR',
          mysqlMessage: error.sqlMessage ?? error.message,
          executedQuery: sql,
        }
      );
    }
  })
);
