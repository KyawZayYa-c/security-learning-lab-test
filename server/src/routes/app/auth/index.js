import { Router } from 'express';
import { sessionRouter } from './session.routes.js';
import { secureAuthRouter } from './secure.routes.js';
import { vulnerableAuthRouter } from './vulnerable.routes.js';

export const authRouter = Router();

authRouter.use('/vulnerable', vulnerableAuthRouter);
authRouter.use('/secure', secureAuthRouter);
authRouter.use(sessionRouter);
