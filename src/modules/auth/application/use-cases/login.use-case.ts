import { Injectable, UnauthorizedException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { UserRepository } from '../../../users/domain/repositories/user.repository';
import { RefreshTokenEntity } from '../../domain/entities/refresh-token.entity';
import { RefreshTokenRepository } from '../../domain/repositories/refresh-token.repository';
import { PasswordHasher } from '../../domain/services/password-hasher';
import { TokenIssuer } from '../../domain/services/token-issuer';
import { AuthResultOutput, AuthUserOutput } from '../dto/auth-result.output';
import { LoginInput } from '../dto/login.input';

@Injectable()
export class LoginUseCase {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly refreshTokenRepository: RefreshTokenRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenIssuer: TokenIssuer,
  ) {}

  async execute(input: LoginInput): Promise<AuthResultOutput> {
    const email = input.email.trim().toLowerCase();
    const user = await this.userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('User account is inactive');
    }

    const passwordOk = await this.passwordHasher.compare(input.password, user.passwordHash);
    if (!passwordOk) {
      throw new UnauthorizedException('Invalid email or password');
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

    const entity = new RefreshTokenEntity(
      randomUUID(),
      jti,
      user.id,
      tokenHash,
      expiresAt,
      null,
      new Date(),
    );

    await this.refreshTokenRepository.replaceForUser(user.id, entity);

    return new AuthResultOutput(
      accessToken,
      refreshToken,
      new AuthUserOutput(user.id, user.email, user.isActive),
    );
  }
}
