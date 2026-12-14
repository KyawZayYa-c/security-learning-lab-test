import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const configDir = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(configDir, '../..');

// Load server/.env (dotenv never overrides variables already set in the process).
dotenv.config({ path: path.join(serverRoot, '.env') });

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1']);
const LOOPBACK_ORIGIN_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

function requireString(name) {
  const value = process.env[name];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(
      `Missing required environment variable ${name}. ` +
        'Copy server/.env.example to server/.env and fill in the database values.'
    );
  }
  return value.trim();
}

function optionalString(name, fallback) {
  const value = process.env[name];
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : fallback;
}

function toInt(name, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  const raw = optionalString(name, String(fallback));
  const value = Number.parseInt(raw, 10);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max} (received "${raw}").`);
  }
  return value;
}

function toBool(name, fallback) {
  const raw = optionalString(name, String(fallback)).toLowerCase();
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  throw new Error(`${name} must be "true" or "false" (received "${raw}").`);
}

function parseLocalOrigins(raw) {
  const origins = raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    throw new Error('CORS_ORIGINS must list at least one local origin.');
  }

  for (const origin of origins) {
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      throw new Error(`CORS_ORIGINS contains an invalid URL: "${origin}".`);
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      throw new Error(`CORS_ORIGINS must use http:// or https://: "${origin}".`);
    }
    if (!LOOPBACK_ORIGIN_HOSTS.has(parsed.hostname)) {
      throw new Error(
        `CORS_ORIGINS must stay local. "${origin}" is not localhost/127.0.0.1. ` +
          'This training lab must not be exposed to a network.'
      );
    }
  }

  return Object.freeze([...new Set(origins)]);
}

const nodeEnv = optionalString('NODE_ENV', 'development');
if (nodeEnv === 'production') {
  throw new Error(
    'Refusing to run the training lab with NODE_ENV=production. ' +
      'This project contains intentionally vulnerable code and is local-only.'
  );
}

const host = optionalString('HOST', '127.0.0.1');
if (!LOOPBACK_HOSTS.has(host)) {
  throw new Error(
    `HOST must be a loopback address (127.0.0.1, localhost, or ::1), received "${host}". ` +
      'Binding the API to another interface could expose vulnerable labs to your network.'
  );
}

const port = toInt('PORT', 4000, { min: 1, max: 65535 });
const corsOrigins = parseLocalOrigins(
  optionalString('CORS_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000')
);

const dbPassword = requireString('DB_PASSWORD');
const aesKeyHex = optionalString('LAB07_AES_KEY_HEX', '');

if (aesKeyHex !== '' && !/^[0-9a-fA-F]{64}$/.test(aesKeyHex)) {
  throw new Error('LAB07_AES_KEY_HEX must be 64 hex characters (32 bytes) when set.');
}

export const env = Object.freeze({
  nodeEnv,
  isTest: nodeEnv === 'test',
  host,
  port,
  corsOrigins,
  bodyLimit: optionalString('LAB_BODY_LIMIT', '100kb'),
  vulnerableEnabled: toBool('ALLOW_VULNERABLE_LABS', false),
  uploadMaxBytes: toInt('LAB_UPLOAD_MAX_BYTES', 524288, { min: 1024, max: 10 * 1024 * 1024 }),
  sessionTtlMinutes: toInt('LAB_SESSION_TTL_MINUTES', 30, { min: 1, max: 24 * 60 }),
  aesKeyHex,
  db: Object.freeze({
    host: optionalString('DB_HOST', '127.0.0.1'),
    port: toInt('DB_PORT', 3306, { min: 1, max: 65535 }),
    user: requireString('DB_USER'),
    password: dbPassword,
    database: requireString('DB_NAME'),
  }),
  usesPlaceholderPassword: dbPassword === '__LAB_DB_PASSWORD__',
});
