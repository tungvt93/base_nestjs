import { UnauthorizedException } from '@nestjs/common';
import { UserEntity } from '../../../users/domain/entities/user.entity';
import { UserRepository } from '../../../users/domain/repositories/user.repository';
import { RefreshTokenNotActiveError } from '../../domain/errors/refresh-token-not-active.error';
import { RefreshTokenEntity } from '../../domain/entities/refresh-token.entity';
import { RefreshTokenRepository } from '../../domain/repositories/refresh-token.repository';
import { PasswordHasher } from '../../domain/services/password-hasher';
import { TokenIssuer } from '../../domain/services/token-issuer';
import { RefreshTokenInput } from '../dto/refresh-token.input';
import { RefreshTokenUseCase } from './refresh-token.use-case';

describe('RefreshTokenUseCase', () => {
  const now = new Date('2026-04-01T00:00:00.000Z');
  const future = new Date('2026-04-08T00:00:00.000Z');
  const user = new UserEntity('user-1', 'admin@example.com', 'password-hash', true, now, now);
  const storedToken = new RefreshTokenEntity(
    'rt-1',
    'current-jti',
    user.id,
    'fingerprint-current',
    future,
    null,
    now,
  );

  function createUseCase(overrides?: { rotate?: jest.Mock }): RefreshTokenUseCase {
    const userRepository = {
      findById: jest.fn().mockResolvedValue(user),
    } as unknown as UserRepository;

    const refreshTokenRepository = {
      findActiveByJti: jest.fn().mockResolvedValue(storedToken),
      rotate:
        overrides?.rotate ??
        jest
          .fn()
          .mockResolvedValue(
            new RefreshTokenEntity(
              'rt-2',
              'new-jti',
              user.id,
              'fingerprint-next',
              future,
              null,
              now,
            ),
          ),
    } as unknown as RefreshTokenRepository;

    const passwordHasher = {
      fingerprint: jest
        .fn()
        .mockReturnValueOnce(storedToken.tokenHash)
        .mockReturnValueOnce('fingerprint-next'),
    } as unknown as PasswordHasher;

    const tokenIssuer = {
      verifyRefreshToken: jest
        .fn()
        .mockResolvedValue({ sub: user.id, email: user.email, jti: storedToken.jti }),
      issueAccessToken: jest.fn().mockResolvedValue('access-token'),
      issueRefreshToken: jest
        .fn()
        .mockResolvedValue({ jti: 'new-jti', token: 'refresh-token-next', expiresAt: future }),
    } as unknown as TokenIssuer;

    return new RefreshTokenUseCase(
      userRepository,
      refreshTokenRepository,
      passwordHasher,
      tokenIssuer,
    );
  }

  it('maps RefreshTokenNotActiveError from rotate to UnauthorizedException', async () => {
    const useCase = createUseCase({
      rotate: jest.fn().mockRejectedValue(new RefreshTokenNotActiveError(storedToken.jti)),
    });

    await expect(useCase.execute(new RefreshTokenInput('refresh-token-current'))).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('bubbles unexpected rotate errors instead of mapping them to UnauthorizedException', async () => {
    const infraError = new Error('database unavailable');
    const useCase = createUseCase({
      rotate: jest.fn().mockRejectedValue(infraError),
    });

    await expect(useCase.execute(new RefreshTokenInput('refresh-token-current'))).rejects.toBe(
      infraError,
    );
  });

  it('returns new tokens and rotates refresh token on success', async () => {
    const rotate = jest.fn().mockResolvedValue(undefined);
    const userRepository = {
      findById: jest.fn().mockResolvedValue(user),
    } as unknown as UserRepository;

    const refreshTokenRepository = {
      findActiveByJti: jest.fn().mockResolvedValue(storedToken),
      rotate,
    } as unknown as RefreshTokenRepository;

    const passwordHasher = {
      fingerprint: jest
        .fn()
        .mockReturnValueOnce(storedToken.tokenHash)
        .mockReturnValueOnce('fingerprint-next'),
    } as unknown as PasswordHasher;

    const tokenIssuer = {
      verifyRefreshToken: jest
        .fn()
        .mockResolvedValue({ sub: user.id, email: user.email, jti: storedToken.jti }),
      issueAccessToken: jest.fn().mockResolvedValue('new-access'),
      issueRefreshToken: jest
        .fn()
        .mockResolvedValue({ jti: 'new-jti', token: 'new-refresh', expiresAt: future }),
    } as unknown as TokenIssuer;

    const useCase = new RefreshTokenUseCase(
      userRepository,
      refreshTokenRepository,
      passwordHasher,
      tokenIssuer,
    );

    const result = await useCase.execute(new RefreshTokenInput('refresh-token-current'));

    expect(result.accessToken).toBe('new-access');
    expect(result.refreshToken).toBe('new-refresh');
    expect(result.user.email).toBe(user.email);
    expect(rotate).toHaveBeenCalledWith(
      storedToken.jti,
      expect.objectContaining({ jti: 'new-jti', tokenHash: 'fingerprint-next' }),
    );
  });

  it('rejects when user is inactive', async () => {
    const inactiveUser = new UserEntity(user.id, user.email, user.passwordHash, false, now, now);
    const userRepository = {
      findById: jest.fn().mockResolvedValue(inactiveUser),
    } as unknown as UserRepository;

    const rotate = jest.fn();
    const refreshTokenRepository = {
      findActiveByJti: jest.fn().mockResolvedValue(storedToken),
      rotate,
    } as unknown as RefreshTokenRepository;

    const passwordHasher = {
      fingerprint: jest.fn().mockReturnValue(storedToken.tokenHash),
    } as unknown as PasswordHasher;

    const tokenIssuer = {
      verifyRefreshToken: jest
        .fn()
        .mockResolvedValue({ sub: user.id, email: user.email, jti: storedToken.jti }),
      issueAccessToken: jest.fn(),
      issueRefreshToken: jest.fn(),
    } as unknown as TokenIssuer;

    const useCase = new RefreshTokenUseCase(
      userRepository,
      refreshTokenRepository,
      passwordHasher,
      tokenIssuer,
    );

    await expect(useCase.execute(new RefreshTokenInput('refresh-token-current'))).rejects.toThrow(
      'User account is inactive',
    );
    expect(rotate).not.toHaveBeenCalled();
  });
});
