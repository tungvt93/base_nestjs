import { Inject, Injectable } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import type { JwtPayload } from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';
import authConfig from '../../../../config/auth.config';
import {
  IssuedRefreshToken,
  TokenIssuer,
  VerifiedRefreshTokenPayload,
} from '../../domain/services/token-issuer';

@Injectable()
export class JwtTokenIssuerService extends TokenIssuer {
  constructor(
    private readonly jwtService: JwtService,
    @Inject(authConfig.KEY)
    private readonly auth: ConfigType<typeof authConfig>,
  ) {
    super();
  }

  async issueAccessToken(payload: { sub: string; email: string }): Promise<string> {
    return this.jwtService.signAsync(
      { sub: payload.sub, email: payload.email },
      {
        secret: this.auth.jwtAccessSecret,
        expiresIn: this.auth.jwtAccessExpiresIn as SignOptions['expiresIn'],
      },
    );
  }

  async issueRefreshToken(payload: { sub: string; email: string }): Promise<IssuedRefreshToken> {
    const jti = randomUUID();
    const token = await this.jwtService.signAsync(
      { sub: payload.sub, email: payload.email, jti },
      {
        secret: this.auth.jwtRefreshSecret,
        expiresIn: this.auth.jwtRefreshExpiresIn as SignOptions['expiresIn'],
      },
    );

    const decoded = this.jwtService.decode(token) as JwtPayload | null;
    const expSec = decoded?.exp;
    if (typeof expSec !== 'number') {
      throw new Error('JWT decode did not return exp for refresh token');
    }

    return {
      jti,
      token,
      expiresAt: new Date(expSec * 1000),
    };
  }

  async verifyRefreshToken(token: string): Promise<VerifiedRefreshTokenPayload> {
    const payload = await this.jwtService.verifyAsync<
      JwtPayload & { sub?: string; email?: string; jti?: string }
    >(token, {
      secret: this.auth.jwtRefreshSecret,
    });

    const sub = typeof payload.sub === 'string' ? payload.sub : undefined;
    const email = typeof payload.email === 'string' ? payload.email : undefined;
    const jti = typeof payload.jti === 'string' ? payload.jti : undefined;

    if (!sub || !email || !jti) {
      throw new Error('Invalid refresh token payload');
    }

    return { sub, email, jti };
  }
}
