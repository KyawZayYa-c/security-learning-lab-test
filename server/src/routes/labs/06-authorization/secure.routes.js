import { Router } from 'express';
import { labLimiter } from '../../../middleware/rateLimit.js';
import { asyncHandler } from '../../../utils/asyncHandler.js';
import { databaseUnavailable, isConnectionError } from '../../../utils/dbErrors.js';
import { HttpError } from '../../../utils/errors.js';
import {
  authenticateDemoUser,
  loadOwnedProfile,
  loadProfileById,
  readDemoCredentials,
  readProfileId,
  shapeOwner,
  shapeProfile,
  updateProfile,
} from './service.js';
import { validateProfileUpdate } from './validation.js';

export const authorizationSecureRouter = Router();

function translate(error, fallbackMessage) {
  if (error instanceof HttpError) return error;
  if (isConnectionError(error)) return databaseUnavailable(error);

  console.error('[lab06] secure handler failed', error.code ?? error.message);
  return new HttpError(500, 'QUERY_ERROR', fallbackMessage);
}

/**
 * POST /api/labs/06-authorization/secure/profiles/:id
 *
 * Authentication is not authorization. The SELECT adds "AND user_id = ?" and
 * binds the viewer's id, so profile 2 is simply not found for Alice.
 */
authorizationSecureRouter.post(
  '/profiles/:id',
  labLimiter,
  asyncHandler(async (req, res) => {
    res.set('Cache-Control', 'no-store');

    try {
      const credentials = readDemoCredentials(req.body);
      const viewer = await authenticateDemoUser(credentials);
      const profileId = readProfileId(req.params.id);

      const row = await loadOwnedProfile(profileId, viewer.id);

      if (!row) {
        const exists = await loadProfileById(profileId);
        if (exists) {
          throw new HttpError(
            403,
            'OWNERSHIP_REQUIRED',
            'That profile belongs to a different account. Change the id back to your own.'
          );
        }
        throw new HttpError(404, 'PROFILE_NOT_FOUND', 'No profile exists with that id.');
      }

      return res.json({
        ok: true,
        data: {
          viewer,
          profile: shapeProfile(row),
          owner: shapeOwner(row),
        },
        teaching: {
          mode: 'secure',
          ownershipCheck: `p.user_id = ${viewer.id}`,
          requestedProfileId: profileId,
          note: 'The query required the profile owner to match the authenticated demo account.',
        },
      });
    } catch (error) {
      throw translate(error, 'The secure profile lookup failed.');
    }
  })
);

/**
 * POST /api/labs/06-authorization/secure/profiles/:id/update
 *
 * Ownership is checked before any UPDATE runs, and the validated values are
 * bound with placeholders.
 */
authorizationSecureRouter.post(
  '/profiles/:id/update',
  labLimiter,
  asyncHandler(async (req, res) => {
    res.set('Cache-Control', 'no-store');

    try {
      const credentials = readDemoCredentials(req.body);
      const viewer = await authenticateDemoUser(credentials);
      const profileId = readProfileId(req.params.id);

      const checked = validateProfileUpdate(req.body);
      if (!checked.ok) {
        throw new HttpError(
          400,
          'VALIDATION_FAILED',
          'One or more profile fields did not pass server-side validation.',
          { fields: checked.fields }
        );
      }

      const existing = await loadProfileById(profileId);
      if (!existing) {
        throw new HttpError(404, 'PROFILE_NOT_FOUND', 'No profile exists with that id.');
      }

      if (existing.user_id !== viewer.id) {
        throw new HttpError(
          403,
          'OWNERSHIP_REQUIRED',
          'You can only update your own profile. The UPDATE never ran.'
        );
      }

      await updateProfile(profileId, checked.values);
      const row = await loadOwnedProfile(profileId, viewer.id);

      return res.json({
        ok: true,
        data: {
          viewer,
          profile: shapeProfile(row),
          owner: shapeOwner(row),
          updatedFields: Object.keys(checked.values),
        },
        teaching: {
          mode: 'secure',
          ownershipCheck: `p.user_id = ${viewer.id}`,
          requestedProfileId: profileId,
          note: 'Ownership was verified before the UPDATE, and only validated fields were written.',
        },
      });
    } catch (error) {
      throw translate(error, 'The secure profile update failed.');
    }
  })
);
