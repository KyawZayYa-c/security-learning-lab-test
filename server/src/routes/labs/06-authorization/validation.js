/**
 * Field checks for the secure Lab 06 update handler.
 *
 * Authorization is the lesson here, so these checks stay simple: type, length,
 * format, and no unknown fields. The point is that a rejected update happens
 * before the UPDATE statement runs.
 */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AUTH_KEYS = new Set(['username', 'password']);
const PROFILE_KEYS = ['fullName', 'email', 'phone', 'address', 'privateNote'];

function text(value) {
  return typeof value === 'string' ? value.trim() : '';
}

export function validateProfileUpdate(body) {
  const source = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
  const fields = {};
  const values = {};

  const fullName = text(source.fullName);
  if (fullName.length < 2 || fullName.length > 100) {
    fields.fullName = 'Full name must be 2 to 100 characters.';
  } else {
    values.full_name = fullName;
  }

  const email = text(source.email).toLowerCase();
  if (email.length > 190 || !EMAIL_PATTERN.test(email)) {
    fields.email = 'Enter an email such as alice@example.com (maximum 190 characters).';
  } else {
    values.email = email;
  }

  const phone = text(source.phone);
  if (phone.length > 40) {
    fields.phone = 'Phone must be 40 characters or fewer.';
  } else {
    values.phone = phone;
  }

  const address = text(source.address);
  if (address.length > 255) {
    fields.address = 'Address must be 255 characters or fewer.';
  } else {
    values.address = address;
  }

  const privateNote = text(source.privateNote);
  if (privateNote.length > 255) {
    fields.privateNote = 'Private note must be 255 characters or fewer.';
  } else {
    values.private_note = privateNote;
  }

  const unknown = Object.keys(source).filter(
    (key) => !AUTH_KEYS.has(key) && !PROFILE_KEYS.includes(key)
  );
  if (unknown.length > 0) {
    fields.form = `Unknown field(s): ${unknown.join(', ')}.`;
  }

  return { ok: Object.keys(fields).length === 0, values, fields };
}
