import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { metaRouter } from './routes/meta.routes.js';
import { progressRouter } from './routes/progress.routes.js';
import { labsRouter } from './routes/labs/index.js';
import { appRouter } from './routes/app/index.js';
import { localRequestGuard } from './middleware/localOnly.js';
import { attachSession } from './middleware/session.js';
import { requestLog } from './middleware/requestLog.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { HttpError } from './utils/errors.js';

export const app = express();

app.disable('x-powered-by');

app.use(
  helmet({
    // The API is called cross-origin (localhost:3000 -> 127.0.0.1:4000) by design.
    // CORS, not CORP, is the access control here.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    // Exact origins only. No wildcard, and credentials stay off because the lab
    // uses bearer tokens (Lab 06) rather than cookies. See /learn/cors later.
    origin(origin, callback) {
      if (!origin) return callback(null, true); // curl / server-to-server has no Origin
      if (env.corsOrigins.includes(origin)) return callback(null, true);
      return callback(
        new HttpError(
          403,
          'CORS_ORIGIN_DENIED',
          `Origin "${origin}" is not allowed. Allowed: ${env.corsOrigins.join(', ')}`
        )
      );
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
    maxAge: 600,
  })
);

app.use(express.json({ limit: env.bodyLimit }));

if (!env.isTest) app.use(requestLog);

// Every API request must arrive from loopback with a loopback Host header.
app.use('/api', localRequestGuard);

app.use('/api', metaRouter);
app.use('/api/progress', progressRouter);
app.use('/api/labs', labsRouter);
// The playground UI reaches these routes through the Next.js /app-api proxy,
// so the session cookie is first-party. Direct cross-origin cookie calls are
// deliberately not enabled (CORS credentials stay off).
app.use('/api/app', attachSession, appRouter);

app.use(notFound);
app.use(errorHandler);
