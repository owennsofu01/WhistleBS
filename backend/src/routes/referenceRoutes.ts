import { Router } from 'express';
import * as referenceController from '../controllers/referenceController';
import { asyncHandler } from '../middleware/requestContext';

/**
 * The minimum a public reporter needs to fill in the form: which categories
 * exist, and which officers can receive a case. Nothing here identifies staff
 * beyond a display name and department.
 */
const router = Router();

router.get('/categories', asyncHandler(referenceController.listPublicCategories));
router.get('/officers', asyncHandler(referenceController.listPublicOfficers));

export default router;
