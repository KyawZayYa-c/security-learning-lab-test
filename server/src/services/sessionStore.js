import crypto from 'node:crypto';
import { env } from '../config/env.js';

/**
 * In-memory session store for the playground application.
 *
 * This is deliberately small: one learner, one local API process, dummy accounts.
 * Sessions disappear when the API restarts, which is a fine trade-off for a lab
 * (and a useful lesson: server-side session state is not durable by itself).
 */
const sessions = new Map();
const ttlMs = env.sessionTtlMinutes * 60 * 1000;

function purgeExpired(now) {
  for (const [id, session] of sessions) {
    if (session.expiresAt <= now) sessions.delete(id);
  }
}

export function createSession(user, via) {
  const now = Date.now();
  purgeExpired(now);

  const id = crypto.randomBytes(32).toString('hex');
  const session = {
    id,
    user: {
      id: user.id,
      username: user.username,
      role: user.role,
      displayName: user.displayName,
    },
    via,
    createdAt: now,
    expiresAt: now + ttlMs,
  };

  sessions.set(id, session);
  return session;
}

export function getSession(id) {
  if (!id) return null;

  const session = sessions.get(id);
  if (!session) return null;

  if (session.expiresAt <= Date.now()) {
    sessions.delete(id);
    return null;
  }

  return session;
}

export function destroySession(id) {
  if (id) sessions.delete(id);
}

export function sessionSummary(session) {
  return {
    expiresAt: new Date(session.expiresAt).toISOString(),
    via: session.via,
  };
}
