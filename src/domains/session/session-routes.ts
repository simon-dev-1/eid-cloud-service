import { Router } from 'express';

import { logoutHandler } from './session-controller.js';

/**
 * @swagger
 * /api/v1/session/logout:
 *   post:
 *     summary: Log out and clear the session cookie
 *     tags: [Session]
 *     description: >
 *       Clears the httpOnly `eid_session` cookie. The session token is stateless, so
 *       "logout" simply tells the browser to drop it.
 *     responses:
 *       '204':
 *         description: Session cookie cleared
 *         headers:
 *           Set-Cookie:
 *             description: "`eid_session` cleared with an expired `Max-Age`"
 *             schema:
 *               type: string
 *       '403':
 *         $ref: '#/components/responses/forbidden'
 */
export const router = Router();

router.post('/api/v1/session/logout', logoutHandler);
