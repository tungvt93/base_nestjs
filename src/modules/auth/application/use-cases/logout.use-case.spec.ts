import { UnauthorizedException } from '@nestjs/common';
import { RefreshTokenEntity } from '../../domain/entities/refresh-token.entity';
import { RefreshTokenRepository } from '../../domain/repositories/refresh-token.repository';
import { PasswordHasher } from '../../domain/services/password-hasher';
import { TokenIssuer } from '../../domain/services/token-issuer';
import { LogoutInput } from '../dto/logout.input';
import { LogoutUseCase } from './logout.use-case';

describe('LogoutUseCase', () => {
  const now = new Date('2026-04-01T00:00:00.000Z');
  const future = new Date('2026-04-08T00:00:00.000Z');
  const jti = 'logout-jti';
  const userId = 'user-1';
  const rawToken = 'raw-refresh-token';
  const stored = new RefreshTokenEntity('rt-1', jti, userId, 'fp-match', future, null, now);

  function createUseCase(deps: {
    refreshTokenRepository?: Partial<RefreshTokenRepository>;
    passwordHasher?: Partial<PasswordHasher>;
    tokenIssuer?: Partial<TokenIssuer>;
  }): LogoutUseCase {
    const refreshTokenRepository = {
      findActiveByJti: jest.fn().mockResolvedValue(stored),
      revokeByJti: jest.fn().mockResolvedValue(undefined),
      ...deps.refreshTokenRepository,
    } as unknown as RefreshTokenRepository;

    const passwordHasher = {
      fingerprint: jest.fn().mockReturnValue('fp-match'),
      ...deps.passwordHasher,
    } as unknown as PasswordHasher;

    const tokenIssuer = {
      verifyRefreshToken: jest.fn().mockResolvedValue({ sub: userId, email: 'a@b.com', jti }),
      ...deps.tokenIssuer,
    } as unknown as TokenIssuer;

    return new LogoutUseCase(refreshTokenRepository, passwordHasher, tokenIssuer);
  }

  it('revokes refresh token when payload and fingerprint match', async () => {
    const revokeByJti = jest.fn().mockResolvedValue(undefined);
    const useCase = createUseCase({ refreshTokenRepository: { revokeByJti } });

    await useCase.execute(new LogoutInput(rawToken));

    expect(revokeByJti).toHaveBeenCalledWith(jti);
  });

  it('rejects when verifyRefreshToken fails', async () => {
    const useCase = createUseCase({
      tokenIssuer: {
        verifyRefreshToken: jest.fn().mockRejectedValue(new Error('bad sig')),
      },
    });

    await expect(useCase.execute(new LogoutInput(rawToken))).rejects.toThrow(UnauthorizedException);
  });

  it('rejects when stored token hash does not match', async () => {
    const useCase = createUseCase({
      passwordHasher: { fingerprint: jest.fn().mockReturnValue('other-fp') },
    });

    await expect(useCase.execute(new LogoutInput(rawToken))).rejects.toThrow(
      'Invalid or expired refresh token',
    );
  });
});
