export interface IssuedRefreshToken {
  jti: string;
  token: string;
  expiresAt: Date;
}

export interface VerifiedRefreshTokenPayload {
  sub: string;
  email: string;
  jti: string;
}

export abstract class TokenIssuer {
  abstract issueAccessToken(payload: { sub: string; email: string }): Promise<string>;

  abstract issueRefreshToken(payload: { sub: string; email: string }): Promise<IssuedRefreshToken>;

  abstract verifyRefreshToken(token: string): Promise<VerifiedRefreshTokenPayload>;
}
