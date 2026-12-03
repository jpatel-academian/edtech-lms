import authenticate from '../middlewares/authenticate.js';
import authorize from '../middlewares/authorize.js';
import { ROLES } from '../constants/index.js';

/** Reusable middleware stacks. */
export const adminOnly = [authenticate, authorize(ROLES.ADMIN)];
export const studentOnly = [authenticate, authorize(ROLES.STUDENT)];
