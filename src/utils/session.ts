import { createHmac, timingSafeEqual } from 'node:crypto';

import { config } from '../config.js';

import type { CookieOptions, Response } from 'express';

export interface SessionPayload {
  vaultId: string;
  exp: number;
}

const b64url = (buffer: Buffer): string => buffer.toString('base64url');

/**
 * Signs a session token: `base64url(payload).base64url(hmac-sha256(secret, base64url(payload)))`.
 * The payload carries the vault id and an absolute expiry (epoch seconds).
 */
export const signSession = (vaultId: string): string => {
  const payload: SessionPayload = {
    vaultId,
    exp: Math.floor(Date.now() / 1000) + config.session.ttlSeconds,
  };
  const encodedPayload = b64url(Buffer.from(JSON.stringify(payload), 'utf8'));
  const signature = createHmac('sha256', config.session.secret).update(encodedPayload).digest();

  return `${encodedPayload}.${b64url(signature)}`;
};

/**
 * Verifies a session token's signature and expiry, returning the payload or `undefined` if
 * invalid/expired. Uses a constant-time comparison for the signature.
 */
export const verifySession = (token: string): SessionPayload | undefined => {
  const [encodedPayload, encodedSignature] = token.split('.');
  if (!encodedPayload || !encodedSignature) {
    return undefined;
  }

  const expected = createHmac('sha256', config.session.secret).update(encodedPayload).digest();
  const provided = Buffer.from(encodedSignature, 'base64url');

  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return undefined;
  }

  let payload: SessionPayload;
  try {
    payload = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as SessionPayload;
  } catch {
    return undefined;
  }

  if (typeof payload.vaultId !== 'string' || typeof payload.exp !== 'number') {
    return undefined;
  }

  if (payload.exp <= Math.floor(Date.now() / 1000)) {
    return undefined;
  }

  return payload;
};

/**
 * Cookie attributes shared by both the "set" and "clear" operations, so the cookie
 * is always removed with the same path/secure/sameSite settings it was issued with.
 */
const baseSessionCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: config.env !== 'local',
  path: '/',
});

/**
 * Centralized cookie attributes for the session cookie. Kept in one place so the
 * httpOnly/secure/sameSite settings cannot drift between handlers.
 */
export const sessionCookieOptions = (): CookieOptions => ({
  ...baseSessionCookieOptions(),
  maxAge: config.session.ttlSeconds * 1000,
});

/**
 * Clears the session cookie on the response (used by the logout endpoint). The
 * token itself is stateless, so "logout" means telling the browser to drop it.
 */
export const clearSessionCookie = (response: Response): void => {
  response.clearCookie(config.session.cookieName, baseSessionCookieOptions());
};
