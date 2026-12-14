/**
 * Uniform JSON error envelope. Stack traces are printed to the server console only.
 */
export function notFound(req, res) {
  res.status(404).json({
    ok: false,
    error: {
      code: 'NOT_FOUND',
      message: `No route for ${req.method} ${req.originalUrl}`,
    },
  });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  const status = Number.isInteger(err.status) ? err.status : 500;
  const code =
    err.code ??
    (typeof err.type === 'string' ? err.type.toUpperCase().replaceAll('.', '_') : 'INTERNAL_ERROR');

  const isExpected = err.expose === true; // messages written for the learner

  if (status >= 500 && !isExpected) {
    console.error(`[error] ${req.method} ${req.originalUrl}`);
    console.error(err);
  } else {
    console.warn(`[warn] ${code}: ${err.message}`);
  }

  res.status(status).json({
    ok: false,
    error: {
      code,
      message: isExpected
        ? err.message
        : 'An internal error occurred. Check the server console for details.',
      ...(err.details ? { details: err.details } : {}),
    },
  });
}
