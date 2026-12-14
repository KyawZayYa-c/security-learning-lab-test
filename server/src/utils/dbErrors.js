import { HttpError } from './errors.js';

const CONNECTION_CODES = new Set([
  'ECONNREFUSED',
  'ETIMEDOUT',
  'PROTOCOL_CONNECTION_LOST',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
]);

/** True when the driver failure means "the database is not usable", not "the query is wrong". */
export function isConnectionError(error) {
  return CONNECTION_CODES.has(error?.code);
}

/**
 * Turn a driver error into a learner-friendly 503 without leaking a stack trace.
 * The API is loopback-only, so the database code is safe to include for debugging.
 */
export function databaseUnavailable(error) {
  console.error('[db]', error.code ?? 'DB_ERROR', error.sqlMessage ?? error.message);
  return new HttpError(
    503,
    'DB_UNAVAILABLE',
    'The database is not reachable. Start MySQL, check server/.env, then retry.',
    { databaseCode: error.code ?? 'DB_ERROR' }
  );
}
