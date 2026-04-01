export class RefreshTokenNotActiveError extends Error {
  constructor(public readonly jti: string) {
    super('Refresh token is no longer active');
    this.name = 'RefreshTokenNotActiveError';
  }
}
