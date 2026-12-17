import * as authService from '../../services/authService.js';
import * as userService from '../../services/userService.js';
import { requireAuth } from '../guards.js';
import { validateLogin, validateProfile, validateRegister } from '../validation/index.js';

export default {
  Query: {
    me: (_, __, ctx) => requireAuth(ctx),
  },
  Mutation: {
    register: (_, { input }) => authService.register(validateRegister(input)),
    login: (_, { input }) => authService.login(validateLogin(input)),
    updateProfile: (_, { input }, ctx) => userService.updateProfile(requireAuth(ctx).id, validateProfile(input)),
  },
};
