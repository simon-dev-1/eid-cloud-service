import { describe, expect, it, jest } from '@jest/globals';
import request from 'supertest';

jest.unstable_mockModule('../src/database/db.js', () => ({
  db: { raw: jest.fn() },
}));

const { default: app } = await import('../src/app.js');
const { config } = await import('../src/config.js');

describe('session endpoints', () => {
  it('POST /api/v1/session/logout clears the session cookie', async () => {
    const response = await request(app).post('/api/v1/session/logout').expect(204);

    const setCookie = response.headers['set-cookie'];
    const cookieHeader = Array.isArray(setCookie) ? setCookie.join(' ') : String(setCookie ?? '');

    expect(cookieHeader).toContain(`${config.session.cookieName}=;`);
    expect(cookieHeader).toMatch(/Expires=/i);
    expect(cookieHeader).toContain('SameSite=Strict');
  });
});
