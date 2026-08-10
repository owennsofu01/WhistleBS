import { Router } from 'express';
import * as authController from '../controllers/authController';
import { authenticate, authorize, requirePasswordRotated } from '../middleware/authenticate';
import { requireCsrfToken } from '../middleware/csrf';
import { loginLimiter, refreshLimiter } from '../middleware/rateLimit';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../middleware/requestContext';
import { changePasswordBody, createStaffBody, loginBody } from '../validation/schemas';

const router = Router();

router.post(
  '/login',
  loginLimiter,
  validate({ body: loginBody }),
  asyncHandler(authController.login),
);

/**
 * Refresh reads an httpOnly cookie, so the browser sends it automatically —
 * which is exactly the shape CSRF exploits. The double-submit token check is
 * what makes it safe.
 */
router.post('/refresh', refreshLimiter, requireCsrfToken, asyncHandler(authController.refresh));

router.post('/logout', authenticate, requireCsrfToken, asyncHandler(authController.logout));

router.get('/me', authenticate, asyncHandler(authController.me));

// Deliberately NOT behind requirePasswordRotated: this is the one action a
// user on an initial password is allowed to take.
router.post(
  '/change-password',
  authenticate,
  requireCsrfToken,
  validate({ body: changePasswordBody }),
  asyncHandler(authController.changePassword),
);

/** Staff accounts are created by an admin only — there is no self-registration. */
router.post(
  '/staff',
  authenticate,
  requirePasswordRotated,
  authorize('admin'),
  requireCsrfToken,
  validate({ body: createStaffBody }),
  asyncHandler(authController.createStaff),
);

export default router;
