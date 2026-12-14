/**
 * Minimal request log for learning: method, path, status, duration.
 * Request bodies are intentionally NOT logged, so payload experiments stay private
 * and the console does not become a place where secrets pile up.
 */
export function requestLog(req, res, next) {
  const startedAt = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    const time = new Date().toISOString();
    console.log(
      `[${time}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${durationMs.toFixed(1)} ms)`
    );
  });

  next();
}
