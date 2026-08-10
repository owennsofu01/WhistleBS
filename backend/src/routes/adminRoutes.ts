import { Router } from 'express';
import * as adminController from '../controllers/adminController';
import * as referenceController from '../controllers/referenceController';
import { authenticate, authorize, requirePasswordRotated } from '../middleware/authenticate';
import { requireCsrfToken } from '../middleware/csrf';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../middleware/requestContext';
import {
  auditQuery,
  createCategoryBody,
  createDepartmentBody,
  idParam,
  setActiveBody,
} from '../validation/schemas';

const router = Router();

// One gate for the whole router — an admin-only surface should not depend on
// each route remembering to guard itself.
router.use(authenticate, requirePasswordRotated, authorize('admin'));

router.get('/users', asyncHandler(adminController.listUsers));
router.patch(
  '/users/:id/active',
  requireCsrfToken,
  validate({ params: idParam, body: setActiveBody }),
  asyncHandler(adminController.setUserActive),
);

router.get('/officers', asyncHandler(referenceController.listOfficers));

router.get('/departments', asyncHandler(referenceController.listDepartments));
router.post(
  '/departments',
  requireCsrfToken,
  validate({ body: createDepartmentBody }),
  asyncHandler(referenceController.createDepartment),
);

router.get('/categories', asyncHandler(referenceController.listCategories));
router.post(
  '/categories',
  requireCsrfToken,
  validate({ body: createCategoryBody }),
  asyncHandler(referenceController.createCategory),
);
router.delete(
  '/categories/:id',
  requireCsrfToken,
  validate({ params: idParam }),
  asyncHandler(referenceController.deleteCategory),
);

/** Read-only view of the append-only trail. There is no endpoint to edit it. */
router.get('/audit', validate({ query: auditQuery }), asyncHandler(adminController.listAudit));

export default router;
