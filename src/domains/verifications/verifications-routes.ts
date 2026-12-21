import { Router } from 'express';

import { createVerificationHandler, pollVerificationHandler } from './verifications-controller.js';
import { verificationIdParams } from './verifications-schemas.js';
import { verificationRateLimiter } from '../../middlewares/rate-limit.js';
import { validate } from '../../middlewares/request-validator.js';

/**
 * @swagger
 * /api/v1/verifications:
 *   post:
 *     summary: Create an eID verification
 *     tags: [Verifications]
 *     description: >
 *       Starts a swiyu eID verification and returns a deeplink to render as a QR code
 *       in the wallet.
 *     responses:
 *       '201':
 *         description: Verification created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CreateVerificationResponse'
 *       '403':
 *         $ref: '#/components/responses/forbidden'
 *       '429':
 *         $ref: '#/components/responses/tooManyRequests'
 *       '502':
 *         $ref: '#/components/responses/externalServiceError'
 *
 * /api/v1/verifications/{id}:
 *   get:
 *     summary: Poll an eID verification
 *     tags: [Verifications]
 *     description: >
 *       Returns the current verification state. On `SUCCESS` the response also sets the
 *       httpOnly `eid_session` cookie and returns the vault id and master key.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *         description: Verification id returned when the verification was created
 *     responses:
 *       '200':
 *         description: Verification state
 *         headers:
 *           Set-Cookie:
 *             description: Set on `SUCCESS` — the httpOnly `eid_session` session cookie
 *             schema:
 *               type: string
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/PollVerificationResponse'
 *       '400':
 *         $ref: '#/components/responses/validationError'
 *       '502':
 *         $ref: '#/components/responses/externalServiceError'
 */
export const router = Router();

router.post('/api/v1/verifications', verificationRateLimiter, createVerificationHandler);
router.get(
  '/api/v1/verifications/:id',
  validate({ params: verificationIdParams }),
  pollVerificationHandler,
);
