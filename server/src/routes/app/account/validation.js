import { HttpError } from '../../../utils/errors.js';

/**
 * Shared field checks for the account-management feature.
 *
 * These are shape checks, not authorization. Whether the caller may update a
 * row is decided by the route (session owner for /profile, admin role for
 * /admin/users). Both routes then bind values with ? placeholders.
 */
export const ACCOUNT_ROLES = ['student', 'teacher', 'admin'];

function asObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'VALIDATION_FAILED', 'Send a JSON object in the request body.');
  }
  return body;
}

export function readDisplayName(body, { required }) {
  const source = asObject(body);
  const value = source.displayName;

  if (value === undefined) {
    if (!required) return undefined;
    throw new HttpError(400, 'VALIDATION_FAILED', 'displayName is required.');
  }

  if (typeof value !== 'string') {
    throw new HttpError(400, 'VALIDATION_FAILED', 'displayName must be a string.');
  }

  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > 100) {
    throw new HttpError(400, 'VALIDATION_FAILED', 'displayName must be 1 to 100 characters.');
  }

  return trimmed;
}

export function readRole(body, { required }) {
  const source = asObject(body);
  const value = source.role;

  if (value === undefined) {
    if (!required) return undefined;
    throw new HttpError(400, 'VALIDATION_FAILED', 'role is required.');
  }

  if (typeof value !== 'string' || !ACCOUNT_ROLES.includes(value)) {
    throw new HttpError(
      400,
      'VALIDATION_FAILED',
      `role must be one of: ${ACCOUNT_ROLES.join(', ')}.`
    );
  }

  return value;
}

export function readAccountId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d{0,9}$/.test(raw)) {
    throw new HttpError(400, 'VALIDATION_FAILED', 'The account id must be a positive integer.');
  }
  return Number(raw);
}

export function shapeAccount(row) {
  return {
    id: row.id,
    username: row.username,
    role: row.role,
    displayName: row.display_name,
    createdAt: row.created_at,
  };
}
