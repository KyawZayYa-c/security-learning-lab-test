import { HttpError } from '../utils/errors.js';
import { env } from '../config/env.js';

const LOOPBACK_ADDRESSES = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);
const LOOPBACK_HOSTNAMES = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

/**
 * Extract the hostname from a Host header without a scheme.
 * "127.0.0.1:4000" -> "127.0.0.1";  "[::1]:4000" -> "[::1]".
 */
function hostnameOf(hostHeader) {
  if (!hostHeader) return '';
  if (hostHeader.startsWith('[')) {
    const end = hostHeader.indexOf(']');
    return end === -1 ? hostHeader : hostHeader.slice(0, end + 1);
  }
  return hostHeader.split(':')[0];
}

export function isLoopbackAddress(address) {
  return LOOPBACK_ADDRESSES.has(address ?? '');
}

/**
 * Defence in depth for every /api request:
 *  - the socket must come from loopback, and
 *  - the Host header must be a loopback name (blocks DNS-rebinding style requests).
 * The server also binds to 127.0.0.1, but this middleware keeps the rule true even
 * if someone edits the code later.
 */
export function localRequestGuard(req, res, next) {
  if (!isLoopbackAddress(req.socket.remoteAddress)) {
    return next(
      new HttpError(403, 'NON_LOCAL_REQUEST', 'This lab API only accepts requests from this machine.')
    );
  }

  const hostname = hostnameOf(req.headers.host);
  if (!LOOPBACK_HOSTNAMES.has(hostname)) {
    return next(
      new HttpError(
        403,
        'NON_LOCAL_HOST',
        'This lab API only accepts requests whose Host is localhost or 127.0.0.1.'
      )
    );
  }

  return next();
}

/**
 * Extra gate for intentionally insecure endpoints.
 * Vulnerable code must never run unless the learner explicitly enabled it.
 */
export function vulnerableGuard(req, res, next) {
  if (env.nodeEnv === 'production') {
    return next(
      new HttpError(403, 'VULNERABLE_LAB_DISABLED', 'Vulnerable labs never run in production mode.')
    );
  }

  if (!env.vulnerableEnabled) {
    return next(
      new HttpError(
        403,
        'VULNERABLE_LAB_DISABLED',
        'Vulnerable labs are disabled. Set ALLOW_VULNERABLE_LABS=true in server/.env, then restart the API.'
      )
    );
  }

  return localRequestGuard(req, res, next);
}
