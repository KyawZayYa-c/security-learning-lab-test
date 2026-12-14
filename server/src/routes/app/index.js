import { Router } from 'express';
import { authRouter } from './auth/index.js';
import { meRouter } from './me.routes.js';
import { profileRouter } from './profile.routes.js';
import { adminRouter } from './admin.routes.js';

export const appRouter = Router();

appRouter.use('/auth', authRouter);
appRouter.use(meRouter);
appRouter.use(profileRouter);
appRouter.use(adminRouter);
