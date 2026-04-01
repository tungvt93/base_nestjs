import { UnauthorizedException } from '@nestjs/common';
import { UserEntity } from '../../../users/domain/entities/user.entity';
import { UserRepository } from '../../../users/domain/repositories/user.repository';
import { RefreshTokenEntity } from '../../domain/entities/refresh-token.entity';
import { RefreshTokenRepository } from '../../domain/repositories/refresh-token.repository';
import { PasswordHasher } from '../../domain/services/password-hasher';
import { TokenIssuer } from '../../domain/services/token-issuer';
import { LoginInput } from '../dto/login.input';
import { LoginUseCase } from './login.use-case';

describe('LoginUseCase', () => {
  const now = new Date('2026-04-01T00:00:00.000Z');
  const future = new Date('2026-04-08T00:00:00.000Z');
  const activeUser = new UserEntity('user-1', 'admin@example.com', 'stored-hash', true, now, now);

  function createUseCase(deps: {
    userRepository?: Partial<UserRepository>;
    refreshTokenRepository?: Partial<RefreshTokenRepository>;
    passwordHasher?: Partial<PasswordHasher>;
    tokenIssuer?: Partial<TokenIssuer>;
  }): LoginUseCase {
    const userRepository = {
      findByEmail: jest.fn().mockResolvedValue(activeUser),
      ...deps.userRepository,
    } as unknown as UserRepository;

    const refreshTokenRepository = {
      replaceForUser: jest.fn().mockResolvedValue(undefined),
      ...deps.refreshTokenRepository,
    } as unknown as RefreshTokenRepository;

    const passwordHasher = {
      compare: jest.fn().mockResolvedValue(true),
      fingerprint: jest.fn().mockReturnValue('fp-refresh'),
      ...deps.passwordHasher,
    } as unknown as PasswordHasher;

    const tokenIssuer = {
      issueAccessToken: jest.fn().mockResolvedValue('access-jwt'),
      issueRefreshToken: jest
        .fn()
        .mockResolvedValue({ jti: 'jti-1', token: 'refresh-jwt', expiresAt: future }),
      ...deps.tokenIssuer,
    } as unknown as TokenIssuer;

    return new LoginUseCase(userRepository, refreshTokenRepository, passwordHasher, tokenIssuer);
  }

  it('returns tokens and persists refresh token on success', async () => {
    const findByEmail = jest.fn().mockResolvedValue(activeUser);
    const replaceForUser = jest.fn().mockResolvedValue(undefined);
    const useCase = createUseCase({
      userRepository: { findByEmail },
      refreshTokenRepository: { replaceForUser },
    });
    const input = new LoginInput('  Admin@Example.COM  ', 'Password123!');

    const result = await useCase.execute(input);

    expect(findByEmail).toHaveBeenCalledWith('admin@example.com');
    expect(result.accessToken).toBe('access-jwt');
    expect(result.refreshToken).toBe('refresh-jwt');
    expect(result.user.email).toBe('admin@example.com');
    expect(result.user.isActive).toBe(true);

    expect(replaceForUser).toHaveBeenCalledWith(activeUser.id, expect.any(RefreshTokenEntity));
  });

  it('rejects when user is not found', async () => {
    const useCase = createUseCase({
      userRepository: { findByEmail: jest.fn().mockResolvedValue(null) },
    });

    await expect(useCase.execute(new LoginInput('x@y.com', 'secret'))).rejects.toThrow(
      UnauthorizedException,
    );
    await expect(useCase.execute(new LoginInput('x@y.com', 'secret'))).rejects.toThrow(
      'Invalid email or password',
    );
  });

  it('rejects inactive user', async () => {
    const inactive = new UserEntity(
      activeUser.id,
      activeUser.email,
      activeUser.passwordHash,
      false,
      now,
      now,
    );
    const useCase = createUseCase({
      userRepository: { findByEmail: jest.fn().mockResolvedValue(inactive) },
    });

    await expect(
      useCase.execute(new LoginInput('admin@example.com', 'Password123!')),
    ).rejects.toThrow('User account is inactive');
  });

  it('rejects wrong password', async () => {
    const useCase = createUseCase({
      passwordHasher: { compare: jest.fn().mockResolvedValue(false) },
    });

    await expect(
      useCase.execute(new LoginInput('admin@example.com', 'wrong-pass')),
    ).rejects.toThrow('Invalid email or password');
  });
});
