import { HttpError } from '../../../utils/errors.js';

export const LOGIN_COLUMNS = 'id, username, role, display_name';

/**
 * Intentionally vulnerable string assembly.
 *
 * This function exists so the mistake is isolated and testable. The value goes
 * straight into SQL: quotes are not escaped, and no placeholder is used.
 * Never copy this pattern into a real application.
 */
export function buildVulnerableLoginQuery(username, password) {
  return {
    sql:
      `SELECT ${LOGIN_COLUMNS} FROM lab01_users ` +
      `WHERE username = '${username}' AND password_plain = '${password}' LIMIT 5`,
    params: [],
  };
}

/**
 * The fixed version: a fixed SQL template plus bound values.
 * mysql2 sends the template and the values separately, so quotes in the
 * username stay data.
 */
export function buildSecureLoginQuery(username, password) {
  return {
    sql:
      `SELECT ${LOGIN_COLUMNS} FROM lab01_users ` +
      'WHERE username = ? AND password_plain = ? LIMIT 1',
    params: [username, password],
  };
}

/** Type/shape checks only. These are not SQL-injection defences. */
export function readLoginInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'VALIDATION_FAILED', 'Send a JSON object with username and password.');
  }

  const { username, password } = body;

  if (typeof username !== 'string' || typeof password !== 'string') {
    throw new HttpError(400, 'VALIDATION_FAILED', 'username and password must both be strings.');
  }

  if (username.length > 200 || password.length > 200) {
    throw new HttpError(400, 'VALIDATION_FAILED', 'username and password are limited to 200 characters in this lab.');
  }

  return { username, password };
}

export function shapeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    username: row.username,
    role: row.role,
    displayName: row.display_name,
  };
}
