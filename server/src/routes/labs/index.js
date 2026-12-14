import { Router } from 'express';
import { sqliVulnerableRouter } from './01-sqli/vulnerable.routes.js';
import { sqliSecureRouter } from './01-sqli/secure.routes.js';
import { validationVulnerableRouter } from './02-input-validation/vulnerable.routes.js';
import { validationSecureRouter } from './02-input-validation/secure.routes.js';
import { authorizationVulnerableRouter } from './06-authorization/vulnerable.routes.js';
import { authorizationSecureRouter } from './06-authorization/secure.routes.js';

/**
 * Lab routers are mounted here as phases are implemented:
 *   01-sqli, 02-input-validation (Phase 4)
 *   03-file-upload, 04-xss (Phase 5)
 *   05-buffer-overflow (Phase 7), 06-authorization, 07-encryption (Phase 6)
 *
 * Each lab exposes /{mode}/... paths. The mode stays in the URL so the server
 * chooses behaviour before parsing input and tests can name the mode.
 */
export const labsRouter = Router();

labsRouter.use('/01-sqli/vulnerable', sqliVulnerableRouter);
labsRouter.use('/01-sqli/secure', sqliSecureRouter);
labsRouter.use('/02-input-validation/vulnerable', validationVulnerableRouter);
labsRouter.use('/02-input-validation/secure', validationSecureRouter);
labsRouter.use('/06-authorization/vulnerable', authorizationVulnerableRouter);
labsRouter.use('/06-authorization/secure', authorizationSecureRouter);
