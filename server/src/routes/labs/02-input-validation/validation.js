import { HttpError } from '../../../utils/errors.js';

export const REGISTRATION_FIELDS = Object.freeze(['fullName', 'email', 'age', 'bio']);

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function asText(value) {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

/**
 * Vulnerable mode: no validation. Every value is coerced to text so the demo
 * can store empty names, ages such as "abc", and oversized biographies.
 * Coercion is not validation; it only keeps the driver from throwing on a type.
 */
export function readUnvalidatedRegistration(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'INVALID_JSON', 'Send a JSON object with the registration fields.');
  }

  return {
    fullName: asText(body.fullName),
    email: asText(body.email),
    age: asText(body.age),
    bio: asText(body.bio),
  };
}

/**
 * Secure mode: server-side allow-list validation.
 * Returns { ok, values } or { ok:false, fields } with one message per field.
 */
export function validateRegistration(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      ok: false,
      fields: { form: 'Send a JSON object with the registration fields.' },
    };
  }

  const fields = {};
  const unknown = Object.keys(body).filter((key) => !REGISTRATION_FIELDS.includes(key));
  if (unknown.length > 0) {
    fields.form = `Unknown field(s): ${unknown.join(', ')}.`;
  }

  const fullName = asText(body.fullName).trim();
  if (fullName.length < 2 || fullName.length > 80) {
    fields.fullName = 'Full name must be between 2 and 80 characters.';
  } else if (CONTROL_CHARS.test(fullName)) {
    fields.fullName = 'Full name contains control characters.';
  }

  const email = asText(body.email).trim().toLowerCase();
  if (email.length === 0) {
    fields.email = 'Email is required.';
  } else if (email.length > 190) {
    fields.email = 'Email must be 190 characters or fewer.';
  } else if (!EMAIL_PATTERN.test(email)) {
    fields.email = 'Enter an email such as learner@example.com.';
  }

  const ageText = asText(body.age).trim();
  const age = Number(ageText);
  if (ageText === '') {
    fields.age = 'Age is required.';
  } else if (!/^\d{1,3}$/.test(ageText) || !Number.isInteger(age) || age < 13 || age > 120) {
    fields.age = 'Age must be a whole number from 13 to 120.';
  }

  const bio = asText(body.bio).trim();
  if (bio.length > 500) {
    fields.bio = 'Bio must be 500 characters or fewer.';
  } else if (CONTROL_CHARS.test(bio)) {
    fields.bio = 'Bio contains control characters.';
  }

  if (Object.keys(fields).length > 0) {
    return { ok: false, fields };
  }

  return {
    ok: true,
    values: {
      fullName,
      email,
      age: String(age),
      bio: bio === '' ? null : bio,
    },
  };
}
