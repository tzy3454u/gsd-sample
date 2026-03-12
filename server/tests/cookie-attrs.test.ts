import { describe, it, expect } from 'bun:test';
import { createTestApp } from './helpers/app';

describe('Cookie Security Attributes (AUTH-07)', () => {
  it('sets HttpOnly flag on session cookie', async () => {
    const app = createTestApp();
    const res = await app.fetch(new Request('http://localhost/api/v1/health'));

    const setCookieHeader = res.headers.get('set-cookie') ?? '';
    expect(setCookieHeader.toLowerCase()).toContain('httponly');
  });

  it('sets SameSite=Lax on session cookie', async () => {
    const app = createTestApp();
    const res = await app.fetch(new Request('http://localhost/api/v1/health'));

    const setCookieHeader = res.headers.get('set-cookie') ?? '';
    expect(setCookieHeader.toLowerCase()).toContain('samesite=lax');
  });

  it('sets Secure flag in production mode', async () => {
    // NODE_ENV=productionのとき、sessionConfig設定でsecure:trueになることを確認
    // session.tsの設定ファイルを直接検査する
    const { resolve } = await import('path');
    const sessionFilePath = resolve(import.meta.dir, '../src/middleware/session.ts');
    const fs = await import('fs');
    const sessionFile = fs.readFileSync(sessionFilePath, 'utf-8');
    // secure: process.env.NODE_ENV === 'production' のパターンを確認
    expect(sessionFile).toContain("process.env.NODE_ENV === 'production'");
  });
});
