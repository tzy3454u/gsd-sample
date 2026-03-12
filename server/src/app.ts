import { Hono } from 'hono';
import { corsConfig } from './middleware/cors';
import { sessionConfig } from './middleware/session';
import routes from './routes/index';

const app = new Hono();

// 1. CORS（最初: preflight OPTIONS リクエストを処理するため）
app.use('/api/*', corsConfig);

// 2. セッション（CSRF より先: CSRF はセッションからトークンを読むため）
//    注意: CSRFミドルウェアとスライド延長ミドルウェアは Plan 02 で追加する
app.use('/api/*', sessionConfig);

// 3. ルート
app.route('/api/v1', routes);

export default app;
