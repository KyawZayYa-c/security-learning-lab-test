import { pool } from '../../../db/pool.js';
import { HttpError } from '../../../utils/errors.js';

/**
 * Lab 06 — Missing Authorization / IDOR.
 *
 * One database, one pair of handlers. The lab endpoint deliberately accepts the
 * demo credentials in the body so a single practice request can identify the
 * viewer and name a profile id; in a real application that identity would come
 * from a session cookie or bearer token, never from the request body.
 *
 * The profiles themselves are real rows in lab06_profiles.
 */
export const PROFILE_SELECT = `
  SELECT
    p.id, p.user_id, p.full_name, p.email, p.phone, p.address,
    p.private_note, p.created_at,
    u.username AS owner_username, u.display_name AS owner_display_name
  FROM lab06_profiles p
  JOIN lab06_users u ON u.id = p.user_id
`;

export function readDemoCredentials(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'VALIDATION_FAILED', 'Send a JSON object with username and password.');
  }

  const { username, password } = body;

  if (typeof username !== 'string' || typeof password !== 'string') {
    throw new HttpError(400, 'VALIDATION_FAILED', 'username and password must both be strings.');
  }

  if (username.length > 80 || password.length > 100) {
    throw new HttpError(400, 'VALIDATION_FAILED', 'Demo credentials are limited in length.');
  }

  return { username, password };
}

export function readProfileId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d{0,9}$/.test(raw)) {
    throw new HttpError(400, 'VALIDATION_FAILED', 'The profile id must be a positive integer.');
  }
  return Number(raw);
}

export async function authenticateDemoUser(credentials) {
  const [rows] = await pool.execute(
    'SELECT id, username, role, display_name FROM lab06_users WHERE username = ? AND password_plain = ? LIMIT 1',
    [credentials.username, credentials.password]
  );

  const row = rows[0];

  if (!row) {
    throw new HttpError(
      401,
      'AUTH_FAILED',
      'Those demo credentials are not valid. Use alice / Alice123!, bob / Bob123!, or admin / Admin123!.'
    );
  }

  return {
    id: row.id,
    username: row.username,
    role: row.role,
    displayName: row.display_name,
  };
}

export function shapeProfile(row) {
  return {
    id: row.id,
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    privateNote: row.private_note,
    createdAt: row.created_at,
  };
}

export function shapeOwner(row) {
  return {
    id: row.user_id,
    username: row.owner_username,
    displayName: row.owner_display_name,
  };
}

/** Read without any ownership condition: the vulnerable behaviour. */
export async function loadProfileById(profileId) {
  const [rows] = await pool.execute(`${PROFILE_SELECT} WHERE p.id = ? LIMIT 1`, [profileId]);
  return rows[0] ?? null;
}

/** Read only when the profile belongs to the viewer: the fixed behaviour. */
export async function loadOwnedProfile(profileId, viewerId) {
  const [rows] = await pool.execute(
    `${PROFILE_SELECT} WHERE p.id = ? AND p.user_id = ? LIMIT 1`,
    [profileId, viewerId]
  );
  return rows[0] ?? null;
}

export function readUnvalidatedProfileFields(body) {
  const fields = {};
  const mapping = {
    fullName: 'full_name',
    email: 'email',
    phone: 'phone',
    address: 'address',
    privateNote: 'private_note',
  };

  for (const [key, column] of Object.entries(mapping)) {
    if (body[key] !== undefined) fields[column] = body[key] == null ? '' : String(body[key]);
  }

  return fields;
}

/**
 * Apply a map of column -> value. Column names come from the fixed mapping in
 * readUnvalidatedProfileFields/validateProfileUpdate, never from the client.
 */
export async function updateProfile(profileId, fields) {
  const columns = Object.keys(fields);
  if (columns.length === 0) return;

  const sets = columns.map((column) => `${column} = ?`);
  const params = columns.map((column) => fields[column]);
  params.push(profileId);

  await pool.execute(`UPDATE lab06_profiles SET ${sets.join(', ')} WHERE id = ?`, params);
}
