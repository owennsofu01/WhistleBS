import { Router } from 'express';
import * as reportController from '../controllers/reportController';
import { authenticate, authorize, requirePasswordRotated } from '../middleware/authenticate';
import { requireCsrfToken } from '../middleware/csrf';
import { submitReportLimiter, trackingLimiter } from '../middleware/rateLimit';
import { handleUploadErrors, uploadEvidence } from '../middleware/upload';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../middleware/requestContext';
import {
  idParam,
  listReportsQuery,
  submitReportBody,
  trackingCodeParam,
  transferBody,
  updateStatusBody,
} from '../validation/schemas';

const router = Router();

/* ---------------------------------------------------------------- public ---
 * Only two routes are reachable without an account, and both are deliberate:
 * filing a report, and checking the status of one you filed.
 * ------------------------------------------------------------------------- */

router.post(
  '/',
  submitReportLimiter,
  uploadEvidence,
  handleUploadErrors,
  validate({ body: submitReportBody }),
  asyncHandler(reportController.submit),
);

router.get(
  '/track/:code',
  trackingLimiter,
  validate({ params: trackingCodeParam }),
  asyncHandler(reportController.track),
);

/* --------------------------------------------------------------- internal ---
 * Everything past this point requires a valid token. Scoping to "cases
 * assigned to me" happens in the service, not here, so a route added later
 * cannot accidentally skip it.
 * ------------------------------------------------------------------------- */

router.use(authenticate, requirePasswordRotated, authorize('admin', 'officer'));

router.get('/', validate({ query: listReportsQuery }), asyncHandler(reportController.list));
router.get('/summary', asyncHandler(reportController.summary));
router.get('/analytics', asyncHandler(reportController.analytics));

router.get('/:id', validate({ params: idParam }), asyncHandler(reportController.getById));

router.patch(
  '/:id/status',
  requireCsrfToken,
  validate({ params: idParam, body: updateStatusBody }),
  asyncHandler(reportController.updateStatus),
);

router.patch(
  '/:id/transfer',
  requireCsrfToken,
  validate({ params: idParam, body: transferBody }),
  asyncHandler(reportController.transfer),
);

/**
 * Evidence is served from here and nowhere else. The files directory is not
 * statically mounted, so this authorisation check cannot be bypassed by
 * guessing a URL.
 */
router.get(
  '/files/:id/download',
  validate({ params: idParam }),
  asyncHandler(reportController.downloadFile),
);

export default router;
