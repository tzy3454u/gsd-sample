import { drizzle } from 'drizzle-orm/bun-sqlite';
import { Database, constants } from 'bun:sqlite';
import * as schema from './schema';

export const sqlite = new Database('./data/app.db', {
  create: true,
});

// WAL モードで並行読み取り性能向上（読み込みを書き込みがブロックしない）
sqlite.run('PRAGMA journal_mode = WAL;');
// WAL ファイルが残留しないよう設定
sqlite.fileControl(constants.SQLITE_FCNTL_PERSIST_WAL, 0);
// 外部キー制約を有効化（SQLite はデフォルト無効）
sqlite.run('PRAGMA foreign_keys = ON;');
// WAL モード用の推奨同期設定
sqlite.run('PRAGMA synchronous = NORMAL;');

export const db = drizzle({ client: sqlite, schema });
