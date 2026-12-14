/**
 * Single server-side source of truth for lab identity.
 * Teaching prose lives in the frontend (web/content/labs/*.js), keyed by `id`.
 * Do not duplicate prose here; the API only exposes identity and availability.
 */
export const LABS = Object.freeze([
  Object.freeze({
    id: '01-sqli',
    number: '01',
    slug: 'sqli',
    title: 'SQL Injection',
    category: 'Injection',
    difficulty: 'beginner',
    summary: 'User input changes the structure of a SQL query and bypasses the login check.',
    modes: Object.freeze(['vulnerable', 'secure']),
  }),
  Object.freeze({
    id: '02-input-validation',
    number: '02',
    slug: 'input-validation',
    title: 'Lack of Input Validation',
    category: 'Validation',
    difficulty: 'beginner',
    summary: 'Unvalidated data is accepted, stored, and later trusted by the application.',
    modes: Object.freeze(['vulnerable', 'secure']),
  }),
  Object.freeze({
    id: '03-file-upload',
    number: '03',
    slug: 'file-upload',
    title: 'Unrestricted File Upload',
    category: 'File Handling',
    difficulty: 'intermediate',
    summary: 'Extension-only checks accept dangerous file types instead of verifying real content.',
    modes: Object.freeze(['vulnerable', 'secure']),
  }),
  Object.freeze({
    id: '04-xss',
    number: '04',
    slug: 'xss',
    title: 'Cross-Site Scripting (XSS)',
    category: 'Client-Side',
    difficulty: 'beginner',
    summary: 'Untrusted text is rendered as HTML, so a harmless alert script executes in the page.',
    modes: Object.freeze(['vulnerable', 'secure']),
  }),
  Object.freeze({
    id: '05-buffer-overflow',
    number: '05',
    slug: 'buffer-overflow',
    title: 'Buffer Overflow',
    category: 'Memory Safety',
    difficulty: 'intermediate',
    summary: 'Writing past a fixed-size buffer corrupts neighbouring memory; bounds checks stop it.',
    modes: Object.freeze(['vulnerable', 'secure']),
  }),
  Object.freeze({
    id: '06-authorization',
    number: '06',
    slug: 'authorization',
    title: 'Missing Authorization / IDOR',
    category: 'Access Control',
    difficulty: 'beginner',
    summary: 'The server trusts an object id or a hidden button instead of checking ownership and role.',
    modes: Object.freeze(['vulnerable', 'secure']),
  }),
  Object.freeze({
    id: '07-encryption',
    number: '07',
    slug: 'encryption',
    title: 'Unencrypted Data',
    category: 'Cryptography',
    difficulty: 'intermediate',
    summary: 'Plaintext passwords and unencrypted secrets are readable by anyone who sees the database.',
    modes: Object.freeze(['vulnerable', 'secure']),
  }),
]);

export function findLab(labId) {
  return LABS.find((lab) => lab.id === labId) ?? null;
}
