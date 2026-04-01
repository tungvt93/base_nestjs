import { Injectable, UnauthorizedException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { UserRepository } from '../../../users/domain/repositories/user.repository';
import { RefreshTokenNotActiveError } from '../../domain/errors/refresh-token-not-active.error';
import { RefreshTokenEntity } from '../../domain/entities/refresh-token.entity';
import { RefreshTokenRepository } from '../../domain/repositories/refresh-token.repository';
import { PasswordHasher } from '../../domain/services/password-hasher';
import { TokenIssuer } from '../../domain/services/token-issuer';
import { AuthResultOutput, AuthUserOutput } from '../dto/auth-result.output';
import { RefreshTokenInput } from '../dto/refresh-token.input';

@Injectable()
export class RefreshTokenUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenIssuer: TokenIssuer,
  ) {}

  async execute(input: RefreshTokenInput): Promise<AuthResultOutput> {
    let payload: Awaited<ReturnType<TokenIssuer['verifyRefreshToken']>>;
    try {
      payload = await this.tokenIssuer.verifyRefreshToken(input.refreshToken);
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const stored = await this.refreshTokenRepository.findActiveByJti(payload.jti);
    if (!stored || stored.userId !== payload.sub || stored.isRevoked || stored.isExpired) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const user = await this.userRepository.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('User account is inactive');
    }

    const incomingFp = this.passwordHasher.fingerprint(input.refreshToken);
    if (incomingFp !== stored.tokenHash) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    const accessToken = await this.tokenIssuer.issueAccessToken({
      sub: user.id,
      email: user.email,
    });

    const {
      jti,
      token: refreshToken,
      expiresAt,
    } = await this.tokenIssuer.issueRefreshToken({
      sub: user.id,
      email: user.email,
    });

    const tokenHash = this.passwordHasher.fingerprint(refreshToken);

    const newEntity = new RefreshTokenEntity(
      randomUUID(),
      jti,
      user.id,
      tokenHash,
      expiresAt,
      null,
      new Date(),
    );

    try {
      await this.refreshTokenRepository.rotate(stored.jti, newEntity);
    } catch (error) {
      if (error instanceof RefreshTokenNotActiveError) {
        throw new UnauthorizedException('Invalid or expired refresh token');
      }

      throw error;
    }

    return new AuthResultOutput(
      accessToken,
      refreshToken,
      new AuthUserOutput(user.id, user.email, user.isActive),
    );
  }
}
