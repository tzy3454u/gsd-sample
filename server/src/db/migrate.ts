import { migrate } from 'drizzle-orm/bun-sqlite/migrator';
import { drizzle } from 'drizzle-orm/bun-sqlite';
import { Database } from 'bun:sqlite';

const sqlite = new Database('./data/app.db', { create: true });
sqlite.run('PRAGMA journal_mode = WAL;');
sqlite.run('PRAGMA foreign_keys = ON;');

const db = drizzle({ client: sqlite });
migrate(db, { migrationsFolder: './drizzle' });

console.log('Migrations applied successfully');
sqlite.close();
