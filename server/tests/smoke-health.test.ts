import { describe, test, expect } from 'bun:test';
import app from '../src/app';

describe('GET /api/v1/health smoke tests', () => {
  test('returns 200 with JSON { status: "ok" }', async () => {
    const req = new Request('http://localhost:3000/api/v1/health');
    const res = await app.fetch(req);

    expect(res.status).toBe(200);

    const body = await res.json() as { status: string; timestamp: string };
    expect(body.status).toBe('ok');
    expect(typeof body.timestamp).toBe('string');
  });

  test('Set-Cookie header contains HttpOnly and SameSite=Lax (AUTH-07)', async () => {
    const req = new Request('http://localhost:3000/api/v1/health');
    const res = await app.fetch(req);

    const setCookie = res.headers.get('Set-Cookie');
    expect(setCookie).not.toBeNull();
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');
  });

  test('Set-Cookie header contains Max-Age=3600 (AUTH-04: session expiry 1 hour)', async () => {
    const req = new Request('http://localhost:3000/api/v1/health');
    const res = await app.fetch(req);

    const setCookie = res.headers.get('Set-Cookie');
    expect(setCookie).not.toBeNull();
    expect(setCookie).toContain('Max-Age=3600');
  });
});
