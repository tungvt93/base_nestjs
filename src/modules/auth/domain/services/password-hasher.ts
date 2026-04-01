/**
 * Password hashing (bcrypt) and deterministic fingerprint for refresh token storage (e.g. SHA-256 hex).
 */
export abstract class PasswordHasher {
  abstract hash(plain: string): Promise<string>;

  abstract compare(plain: string, hash: string): Promise<boolean>;

  /** Deterministic digest for persisting/looking up refresh tokens in `tokenHash`. */
  abstract fingerprint(plain: string): string;
}
