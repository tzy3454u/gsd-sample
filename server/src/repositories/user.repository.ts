import { eq } from 'drizzle-orm';
import { db } from '../db/client';
import { users } from '../db/schema';
import type { User } from '../db/schema';

/**
 * ユーザー名でユーザーを検索する。
 * @param username - 検索するユーザー名
 * @returns User または undefined
 */
export async function findByUsername(username: string): Promise<User | undefined> {
  const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
  return result[0];
}

/**
 * 新しいユーザーを作成する。
 * @param username - ユーザー名
 * @param passwordHash - ハッシュ化済みパスワード
 * @returns 作成されたUser
 */
export async function createUser(username: string, passwordHash: string): Promise<User> {
  const now = new Date();
  const result = await db
    .insert(users)
    .values({
      username,
      passwordHash,
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  return result[0];
}
