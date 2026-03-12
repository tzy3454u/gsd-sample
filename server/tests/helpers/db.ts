// テスト用インメモリDBセットアップ（ディスクに書き込まない）
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { Database } from 'bun:sqlite';
import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import * as schema from '../../src/db/schema';
import { resolve } from 'path';

export function createTestDb() {
  const sqlite = new Database(':memory:');
  sqlite.run('PRAGMA foreign_keys = ON;');
  const db = drizzle({ client: sqlite, schema });
  // migrationsFolder はサーバーディレクトリ基準
  migrate(db, { migrationsFolder: resolve(import.meta.dir, '../../drizzle') });
  return { db, sqlite };
}
