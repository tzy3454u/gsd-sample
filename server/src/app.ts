import { Hono } from 'hono';
import { corsConfig } from './middleware/cors';
import { sessionConfig, slidingSessionMiddleware } from './middleware/session';
import { csrfMiddleware } from './middleware/csrf';
import routes from './routes/index';
import authRoutes from './routes/auth';

const app = new Hono();

// 1. CORS（最初: preflight OPTIONS リクエストを処理するため）
app.use('/api/*', corsConfig);

// 2. セッション（CSRF より先: CSRF はセッションからトークンを読むため）
app.use('/api/*', sessionConfig);

// 3. スライド延長（セッション確立後: ユーザーが認証済みかを確認するため）
app.use('/api/*', slidingSessionMiddleware);

// 4. CSRF（セッション確立後: セッションからトークンを読む）
app.use('/api/*', csrfMiddleware);

// 5. 認証ルート
app.route('/api/v1/auth', authRoutes);

// 6. その他のルート
app.route('/api/v1', routes);

export default app;
