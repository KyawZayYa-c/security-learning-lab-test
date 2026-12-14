import { Router } from 'express';
import { pool } from '../../../db/pool.js';
import { labLimiter } from '../../../middleware/rateLimit.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { databaseUnavailable } from '../../../utils/dbErrors.js';
import { HttpError } from '../../../utils/errors.js';
import { validateRegistration } from './validation.js';

export const validationSecureRouter = Router();

/**
 * POST /api/labs/02-input-validation/secure/register
 *
 * The same feature with a server-side allow-list. Invalid requests stop at 400
 * with per-field messages; nothing reaches MySQL. Client-side checks are
 * usability only and are never trusted here.
 */
validationSecureRouter.post(
  '/register',
  labLimiter,
  asyncHandler(async (req, res) => {
    const result = validateRegistration(req.body);

    if (!result.ok) {
      throw new HttpError(
        400,
        'VALIDATION_FAILED',
        'One or more fields did not pass server-side validation.',
        { fields: result.fields }
      );
    }

    try {
      const [insert] = await pool.execute(
        'INSERT INTO lab02_registrations (full_name, email, age, bio) VALUES (?, ?, ?, ?)',
        [result.values.fullName, result.values.email, result.values.age, result.values.bio]
      );

      res.json({
        ok: true,
        data: {
          saved: true,
          id: insert.insertId,
          stored: result.values,
        },
        teaching: {
          mode: 'secure',
          checksRun: [
            'fullName: trimmed, 2-80 characters, control characters rejected',
            'email: trimmed, lowercased, format and length checked',
            'age: whole number from 13 to 120',
            'bio: optional, 500 characters or fewer',
            'unknown fields rejected',
          ],
          note: 'Validation happened on the server before the INSERT. A hidden or edited form field cannot bypass it.',
        },
      });
    } catch (error) {
      throw databaseUnavailable(error);
    }
  })
);
