import { Router } from 'express';
import { env } from '../config/env.js';
import { LABS } from '../config/labs.js';
import { checkDatabase } from '../db/pool.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const metaRouter = Router();

/** Liveness + database reachability. 503 means the API is up but MySQL is not usable. */
metaRouter.get(
  '/health',
  asyncHandler(async (req, res) => {
    const database = await checkDatabase();
    const data = {
      server: 'up',
      database: database.ok ? 'up' : 'down',
      ...(database.ok
        ? {}
        : { databaseCode: database.code, databaseMessage: database.message }),
      timestamp: new Date().toISOString(),
    };

    res.status(database.ok ? 200 : 503).json({ ok: database.ok, data });
  })
);

/** Runtime facts the frontend needs to render the mode toggle honestly. */
metaRouter.get('/meta', (req, res) => {
  res.json({
    ok: true,
    data: {
      name: 'Security Learning Lab API',
      version: '0.1.0',
      nodeEnv: env.nodeEnv,
      host: env.host,
      port: env.port,
      vulnerableEnabled: env.vulnerableEnabled,
      limits: {
        bodyLimit: env.bodyLimit,
        uploadMaxBytes: env.uploadMaxBytes,
      },
    },
  });
});

/** Lab registry for the dashboard and navigation. */
metaRouter.get('/labs', (req, res) => {
  const labs = LABS.map((lab) => ({
    ...lab,
    availableModes: lab.modes.filter((mode) => mode === 'secure' || env.vulnerableEnabled),
  }));

  res.json({
    ok: true,
    data: {
      total: labs.length,
      vulnerableEnabled: env.vulnerableEnabled,
      labs,
    },
  });
});
