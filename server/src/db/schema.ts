import { sqliteTable, integer, text } from 'drizzle-orm/sqlite-core';

// ユーザーテーブル（Phase 2 で insert/query を使用）
export const users = sqliteTable('users', {
  id:           integer('id').primaryKey({ autoIncrement: true }),
  username:     text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt:    integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt:    integer('updated_at', { mode: 'timestamp' }).notNull(),
});

// カテゴリテーブル（ユーザーごと管理。色・アイコンあり）
export const categories = sqliteTable('categories', {
  id:        integer('id').primaryKey({ autoIncrement: true }),
  userId:    integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  name:      text('name').notNull(),
  color:     text('color'),    // 例: '#FF5733'（任意）
  icon:      text('icon'),     // 例: 'work', 'home'（任意）
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

// Todo テーブル（Phase 3 で CRUD 実装）
export const todos = sqliteTable('todos', {
  id:          integer('id').primaryKey({ autoIncrement: true }),
  userId:      integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  categoryId:  integer('category_id').references(() => categories.id, { onDelete: 'set null' }),
  title:       text('title').notNull(),
  description: text('description'),
  dueAt:       integer('due_at', { mode: 'timestamp' }),
  priority:    text('priority', { enum: ['low', 'medium', 'high'] }).notNull().default('medium'),
  completed:   integer('completed', { mode: 'boolean' }).notNull().default(false),
  completedAt: integer('completed_at', { mode: 'timestamp' }),
  createdAt:   integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt:   integer('updated_at', { mode: 'timestamp' }).notNull(),
});

// 型エクスポート（サービス層での型安全）
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Todo = typeof todos.$inferSelect;
export type NewTodo = typeof todos.$inferInsert;
export type Category = typeof categories.$inferSelect;
