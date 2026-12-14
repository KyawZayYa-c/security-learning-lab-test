import { Router } from 'express';
import { pool } from '../../../db/pool.js';
import { vulnerableGuard } from '../../../middleware/localOnly.js';
import { vulnerableLimiter } from '../../../middleware/rateLimit.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { databaseUnavailable } from '../../../utils/dbErrors.js';
import { readUnvalidatedRegistration } from './validation.js';

export const validationVulnerableRouter = Router();

/**
 * POST /api/labs/02-input-validation/vulnerable/register
 *
 * Deliberately insecure: the handler stores whatever arrives. Empty names,
 * malformed emails, age "abc", and oversized text all reach MySQL.
 * The INSERT is parameterized on purpose: this lab isolates missing validation
 * from SQL injection (Lab 01).
 */
validationVulnerableRouter.post(
  '/register',
  vulnerableLimiter,
  vulnerableGuard,
  asyncHandler(async (req, res) => {
    const values = readUnvalidatedRegistration(req.body);

    try {
      const [result] = await pool.execute(
        'INSERT INTO lab02_registrations (full_name, email, age, bio) VALUES (?, ?, ?, ?)',
        [values.fullName, values.email, values.age, values.bio]
      );

      res.json({
        ok: true,
        data: {
          saved: true,
          id: result.insertId,
          stored: values,
        },
        teaching: {
          mode: 'vulnerable',
          checksRun: [],
          note: 'Nothing was validated. The database accepted the values exactly as supplied.',
          reminder: 'Column limits are not validation; they only fail after invalid data reached the database.',
        },
      });
    } catch (error) {
      throw databaseUnavailable(error);
    }
  })
);
