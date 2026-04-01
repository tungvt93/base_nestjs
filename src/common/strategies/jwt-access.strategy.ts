import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AuthConfig } from '../../config/auth.config';

export type JwtAccessUser = {
  userId: string;
  email: string;
};

type AccessJwtPayload = {
  sub: string;
  email: string;
};

@Injectable()
export class JwtAccessStrategy extends PassportStrategy(Strategy, 'jwt-access') {
  constructor(configService: ConfigService) {
    const auth = configService.get<AuthConfig>('auth');
    if (!auth) {
      throw new Error('Missing auth config');
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: auth.jwtAccessSecret,
    });
  }

  validate(payload: AccessJwtPayload): JwtAccessUser {
    return { userId: payload.sub, email: payload.email };
  }
}
