import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import type { SignOptions } from 'jsonwebtoken';
import type { AuthConfig } from '../../config/auth.config';
import { JwtAccessGuard } from '../../common/guards/jwt-access.guard';
import { JwtAccessStrategy } from '../../common/strategies/jwt-access.strategy';
import { UsersModule } from '../users/users.module';
import { GetMeUseCase } from './application/use-cases/get-me.use-case';
import { LoginUseCase } from './application/use-cases/login.use-case';
import { LogoutUseCase } from './application/use-cases/logout.use-case';
import { RefreshTokenUseCase } from './application/use-cases/refresh-token.use-case';
import { RefreshTokenRepository } from './domain/repositories/refresh-token.repository';
import { PasswordHasher } from './domain/services/password-hasher';
import { TokenIssuer } from './domain/services/token-issuer';
import { PrismaRefreshTokenRepository } from './infrastructure/persistence/prisma/prisma-refresh-token.repository';
import { BcryptPasswordHasher } from './infrastructure/security/bcrypt-password-hasher.service';
import { JwtTokenIssuerService } from './infrastructure/security/jwt-token-issuer.service';
import { AuthController } from './presentation/http/controllers/auth.controller';

@Module({
  imports: [
    UsersModule,
    PassportModule.register({ session: false }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const auth = configService.get<AuthConfig>('auth');
        if (!auth) {
          throw new Error('Missing auth config');
        }
        return {
          secret: auth.jwtAccessSecret,
          signOptions: {
            expiresIn: auth.jwtAccessExpiresIn as SignOptions['expiresIn'],
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [
    { provide: RefreshTokenRepository, useClass: PrismaRefreshTokenRepository },
    { provide: PasswordHasher, useClass: BcryptPasswordHasher },
    { provide: TokenIssuer, useClass: JwtTokenIssuerService },
    JwtAccessStrategy,
    JwtAccessGuard,
    LoginUseCase,
    RefreshTokenUseCase,
    LogoutUseCase,
    GetMeUseCase,
  ],
  exports: [LoginUseCase, RefreshTokenUseCase, LogoutUseCase, GetMeUseCase],
})
export class AuthModule {}
