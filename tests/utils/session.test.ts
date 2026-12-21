import { beforeEach, describe, expect, it } from '@jest/globals';

import { setConfig } from '../../src/config.ts';
import { sessionCookieOptions, signSession, verifySession } from '../../src/utils/session.ts';
import { testConfig } from '../test-utils.ts';

beforeEach(() => {
  setConfig({
    ...testConfig,
    session: { ...testConfig.session, secret: 'test-secret', ttlSeconds: 60 },
  });
});

describe('session', () => {
  it('round-trips a signed session payload', () => {
    const token = signSession('vault-123');

    const payload = verifySession(token);

    expect(payload?.vaultId).toBe('vault-123');
  });

  it('uses the configured TTL for token expiry and cookie maxAge', () => {
    const before = Math.floor(Date.now() / 1000);
    const token = signSession('vault-123');
    const after = Math.floor(Date.now() / 1000);
    const [encodedPayload] = token.split('.');
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      exp: number;
    };

    expect(payload.exp).toBeGreaterThanOrEqual(before + 60);
    expect(payload.exp).toBeLessThanOrEqual(after + 60);
    expect(sessionCookieOptions()).toMatchObject({
      httpOnly: true,
      sameSite: 'strict',
      path: '/',
      maxAge: 60_000,
    });
  });

  it('rejects a tampered signature', () => {
    const token = signSession('vault-123');
    const [head, signature] = token.split('.');
    const tampered = `${head}.${`0${signature}`.slice(0, signature.length)}`;

    expect(verifySession(tampered)).toBeUndefined();
  });

  it('rejects a token signed with a different secret', () => {
    const token = signSession('vault-123');

    setConfig({
      ...testConfig,
      session: { ...testConfig.session, secret: 'other-secret', ttlSeconds: 60 },
    });

    expect(verifySession(token)).toBeUndefined();
  });

  it('rejects an expired token', () => {
    setConfig({
      ...testConfig,
      session: { ...testConfig.session, secret: 'test-secret', ttlSeconds: 0 },
    });

    const token = signSession('vault-123');

    expect(verifySession(token)).toBeUndefined();
  });

  it('rejects malformed tokens', () => {
    expect(verifySession('not-a-token')).toBeUndefined();
    expect(verifySession('onlyone.part')).toBeUndefined();
    expect(verifySession('a.b.c')).toBeUndefined();
  });
});
