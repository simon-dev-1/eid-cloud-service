import { Router } from 'express';

import { logoutHandler } from './session-controller.js';

export const router = Router();

router.post('/api/v1/session/logout', logoutHandler);
