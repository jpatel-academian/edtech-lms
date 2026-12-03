import { Router } from 'express';
import authenticate from '../middlewares/authenticate.js';
import validate from '../middlewares/validate.js';
import { loginRules, registerRules } from '../validators/auth.validator.js';
import * as auth from '../controllers/authController.js';

const router = Router();

router.post('/register', registerRules, validate, auth.register);
router.post('/login', loginRules, validate, auth.login);
router.get('/me', authenticate, auth.me);

export default router;
