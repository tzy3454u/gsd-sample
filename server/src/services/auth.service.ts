import * as userRepository from '../repositories/user.repository';
import type { User } from '../db/schema';
import type { Session } from 'hono-sessions';

/**
 * 新しいユーザーを登録する。
 * @param username - ユーザー名
 * @param password - 平文パスワード（argon2idでハッシュ化）
 * @returns 作成されたUser、またはユーザー名重複時はnull
 */
export async function register(username: string, password: string): Promise<User | null> {
  try {
    const passwordHash = await Bun.password.hash(password);
    return await userRepository.createUser(username, passwordHash);
  } catch {
    // UNIQUE制約違反（重複ユーザー名）
    return null;
  }
}

/**
 * ユーザー認証を行う。
 * @param username - ユーザー名
 * @param password - 平文パスワード
 * @returns 認証成功時はUser、失敗時は{ reason: 'user_not_found' | 'wrong_password' }
 */
export async function login(
  username: string,
  password: string,
): Promise<User | { reason: 'user_not_found' | 'wrong_password' }> {
  const user = await userRepository.findByUsername(username);
  if (!user) {
    return { reason: 'user_not_found' };
  }

  const isValid = await Bun.password.verify(password, user.passwordHash);
  if (!isValid) {
    return { reason: 'wrong_password' };
  }

  return user;
}

/**
 * セッションを削除してログアウトする。
 */
export function logout(session: Session): void {
  session.deleteSession();
}
