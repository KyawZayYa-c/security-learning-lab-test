import mysql from 'mysql2/promise';
import { env } from '../config/env.js';

/**
 * One shared pool for the whole API.
 *
 * Security-relevant defaults:
 *  - multipleStatements: false  → an injected `; DROP ...` cannot chain a second statement
 *  - connectionLimit: 5         → a local training app needs very few connections
 *  - dateStrings: true          → timestamps come back readable, easier to compare in the lab UI
 */
export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  waitForConnections: true,
  connectionLimit: 5,
  queueLimit: 0,
  charset: 'utf8mb4',
  timezone: 'Z',
  dateStrings: true,
  connectTimeout: 5000,
  multipleStatements: false,
  // MySQL 8 defaults to caching_sha2_password. The lab database lives on
  // loopback, so allowing the client to fetch the server's RSA key here is
  // safe and keeps the local setup one-step. Never enable this for a remote DB.
  allowPublicKeyRetrieval: true,
});

/**
 * Non-throwing health probe. Returns { ok:true } or { ok:false, code, message }.
 * The message is shown only on this loopback-only lab API.
 */
export async function checkDatabase() {
  try {
    await pool.query('SELECT 1 AS ok');
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      code: error.code ?? 'DB_ERROR',
      message: error.sqlMessage ?? error.message,
    };
  }
}

export async function closePool() {
  await pool.end();
}
