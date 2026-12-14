import { Router } from 'express';
import { LABS, findLab } from '../config/labs.js';
import { pool } from '../db/pool.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/errors.js';

export const progressRouter = Router();

function databaseUnavailable(error) {
  console.error('[progress] database error:', error.code, error.message);
  return new HttpError(
    503,
    'DB_UNAVAILABLE',
    'The database is not reachable. Run database/setup.sql, check server/.env, then restart the API.',
    { databaseCode: error.code ?? 'DB_ERROR' }
  );
}

async function readSummary() {
  const [rows] = await pool.query(
    'SELECT lab_id, score, completed_at FROM lab_progress ORDER BY completed_at ASC'
  );

  const total = LABS.length;
  const completed = rows.length;

  return {
    total,
    completed,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
    labs: rows.map((row) => ({
      labId: row.lab_id,
      score: row.score,
      completedAt: row.completed_at,
    })),
  };
}

progressRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    try {
      res.json({ ok: true, data: await readSummary() });
    } catch (error) {
      throw databaseUnavailable(error);
    }
  })
);

progressRouter.post(
  '/:labId/complete',
  asyncHandler(async (req, res) => {
    const lab = findLab(req.params.labId);
    if (!lab) {
      throw new HttpError(404, 'LAB_NOT_FOUND', `Unknown lab id "${req.params.labId}".`);
    }

    const score = req.body?.score ?? null;
    if (score !== null && (!Number.isInteger(score) || score < 0 || score > 100)) {
      throw new HttpError(400, 'VALIDATION_FAILED', 'score must be an integer from 0 to 100.');
    }

    try {
      await pool.execute(
        `INSERT INTO lab_progress (lab_id, score) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE score = ?, completed_at = CURRENT_TIMESTAMP`,
        [lab.id, score, score]
      );
      res.json({ ok: true, data: await readSummary() });
    } catch (error) {
      throw databaseUnavailable(error);
    }
  })
);

/** Clears only progress rows. The safe reset for the dashboard. */
progressRouter.post(
  '/reset',
  asyncHandler(async (req, res) => {
    try {
      const [result] = await pool.execute('DELETE FROM lab_progress');
      res.json({
        ok: true,
        data: { cleared: result.affectedRows, ...(await readSummary()) },
      });
    } catch (error) {
      throw databaseUnavailable(error);
    }
  })
);
