import { cors } from 'hono/cors';

export const corsConfig = cors({
  origin: process.env.NODE_ENV === 'production'
    ? process.env.FRONTEND_URL!          // 本番: 環境変数で指定
    : ['http://localhost:5173'],         // 開発: Vite デフォルトポート
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'X-CSRF-Token'],
  exposeHeaders: ['X-CSRF-Token'],      // フロントエンドが CSRF トークンを読み取れるよう公開
  credentials: true,                    // Cookie 送受信に必須
  maxAge: 3600,
});
