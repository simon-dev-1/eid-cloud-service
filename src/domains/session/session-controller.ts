import { clearSessionCookie } from '../../utils/session.js';

import type { Request, Response } from 'express';

export const logoutHandler = (_request: Request, response: Response): void => {
  clearSessionCookie(response);
  response.status(204).send();
};
