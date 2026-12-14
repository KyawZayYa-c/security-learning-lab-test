import { Router } from 'express';
import { vulnerableGuard } from '../../../middleware/localOnly.js';
import { vulnerableLimiter } from '../../../middleware/rateLimit.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { databaseUnavailable, isConnectionError } from '../../../utils/dbErrors.js';
import { HttpError } from '../../../utils/errors.js';
import {
  authenticateDemoUser,
  loadProfileById,
  readDemoCredentials,
  readProfileId,
  readUnvalidatedProfileFields,
  shapeOwner,
  shapeProfile,
  updateProfile,
} from './service.js';

export const authorizationVulnerableRouter = Router();

function translate(error, fallbackMessage) {
  if (error instanceof HttpError) return error;
  if (isConnectionError(error)) return databaseUnavailable(error);

  console.error('[lab06] vulnerable handler failed', error.code ?? error.message);
  return new HttpError(500, 'QUERY_ERROR', fallbackMessage);
}

/**
 * POST /api/labs/06-authorization/vulnerable/profiles/:id
 *
 * Authentication happens, then the profile is fetched by the id in the URL with
 * NO ownership condition. Alice can read Bob's row by changing 1 to 2.
 */
authorizationVulnerableRouter.post(
  '/profiles/:id',
  vulnerableLimiter,
  vulnerableGuard,
  asyncHandler(async (req, res) => {
    res.set('Cache-Control', 'no-store');

    try {
      const credentials = readDemoCredentials(req.body);
      const viewer = await authenticateDemoUser(credentials);
      const profileId = readProfileId(req.params.id);

      const row = await loadProfileById(profileId);

      if (!row) {
        throw new HttpError(404, 'PROFILE_NOT_FOUND', 'No profile exists with that id.');
      }

      const own = row.user_id === viewer.id;

      return res.json({
        ok: true,
        data: {
          viewer,
          profile: shapeProfile(row),
          owner: shapeOwner(row),
        },
        teaching: {
          mode: 'vulnerable',
          ownershipCheck: 'none',
          requestedProfileId: profileId,
          note: own
            ? 'This profile belongs to the signed-in demo account.'
            : `No ownership check ran. ${viewer.username} (id ${viewer.id}) read profile ${profileId}, which belongs to ${row.owner_username}.`,
        },
      });
    } catch (error) {
      throw translate(error, 'The vulnerable profile lookup failed.');
    }
  })
);

/**
 * POST /api/labs/06-authorization/vulnerable/profiles/:id/update
 *
 * The same missing check on write: any authenticated demo account can change
 * any profile row. Values are still bound with placeholders, so this lab stays
 * on authorization and does not become a second SQL-injection lesson.
 */
authorizationVulnerableRouter.post(
  '/profiles/:id/update',
  vulnerableLimiter,
  vulnerableGuard,
  asyncHandler(async (req, res) => {
    res.set('Cache-Control', 'no-store');

    try {
      const credentials = readDemoCredentials(req.body);
      const viewer = await authenticateDemoUser(credentials);
      const profileId = readProfileId(req.params.id);
      const fields = readUnvalidatedProfileFields(req.body);

      if (Object.keys(fields).length === 0) {
        throw new HttpError(400, 'VALIDATION_FAILED', 'Send at least one profile field to update.');
      }

      const existing = await loadProfileById(profileId);
      if (!existing) {
        throw new HttpError(404, 'PROFILE_NOT_FOUND', 'No profile exists with that id.');
      }

      await updateProfile(profileId, fields);
      const row = await loadProfileById(profileId);

      return res.json({
        ok: true,
        data: {
          viewer,
          profile: shapeProfile(row),
          owner: shapeOwner(row),
          updatedFields: Object.keys(fields),
        },
        teaching: {
          mode: 'vulnerable',
          ownershipCheck: 'none',
          requestedProfileId: profileId,
          note: `No ownership check ran. ${viewer.username} (id ${viewer.id}) changed profile ${profileId}, owned by ${row.owner_username}.`,
        },
      });
    } catch (error) {
      throw translate(error, 'The vulnerable profile update failed.');
    }
  })
);
