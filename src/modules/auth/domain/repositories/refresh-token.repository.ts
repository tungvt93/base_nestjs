import { RefreshTokenEntity } from '../entities/refresh-token.entity';

export abstract class RefreshTokenRepository {
  /**
   * Starter semantic: each user has at most one active refresh token.
   * Implementations should revoke/replace the previous active token atomically if possible.
   */
  abstract replaceForUser(userId: string, entity: RefreshTokenEntity): Promise<RefreshTokenEntity>;

  /**
   * Rotate the current active refresh token into a new one atomically.
   * Implementations should revoke the current token and persist the new token in one transaction.
   * Throws `RefreshTokenNotActiveError` when `currentJti` is no longer active.
   */
  abstract rotate(currentJti: string, entity: RefreshTokenEntity): Promise<RefreshTokenEntity>;

  /** Active = not revoked; caller may also check `expiresAt`. */
  abstract findActiveByJti(jti: string): Promise<RefreshTokenEntity | null>;

  abstract revokeByJti(jti: string): Promise<void>;
}
