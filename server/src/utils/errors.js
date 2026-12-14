/**
 * An error that carries an HTTP status and a stable machine-readable code.
 * The global error handler turns this into the standard JSON envelope:
 *   { ok: false, error: { code, message, details? } }
 */
export class HttpError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
    this.details = details;
    // Mark the message as safe to show to the client (it was written for learners).
    this.expose = true;
  }
}
