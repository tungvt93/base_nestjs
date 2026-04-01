import { Injectable, UnauthorizedException } from '@nestjs/common';
import { RefreshTokenRepository } from '../../domain/repositories/refresh-token.repository';
import { PasswordHasher } from '../../domain/services/password-hasher';
import { TokenIssuer } from '../../domain/services/token-issuer';
import { LogoutInput } from '../dto/logout.input';

@Injectable()
export class LogoutUseCase {
  constructor(
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenIssuer: TokenIssuer,
  ) {}

  async execute(input: LogoutInput): Promise<void> {
    let payload: Awaited<ReturnType<TokenIssuer['verifyRefreshToken']>>;
    try {
      payload = await this.tokenIssuer.verifyRefreshToken(input.refreshToken);
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const tokenHash = this.passwordHasher.fingerprint(input.refreshToken);
    const stored = await this.refreshTokenRepository.findActiveByJti(payload.jti);
    if (
      !stored ||
      stored.userId !== payload.sub ||
      stored.isRevoked ||
      stored.tokenHash !== tokenHash
    ) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    await this.refreshTokenRepository.revokeByJti(payload.jti);
  }
}
