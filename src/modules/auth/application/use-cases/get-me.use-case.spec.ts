import { UnauthorizedException } from '@nestjs/common';
import { UserEntity } from '../../../users/domain/entities/user.entity';
import { UserRepository } from '../../../users/domain/repositories/user.repository';
import { GetMeInput } from '../dto/get-me.input';
import { GetMeUseCase } from './get-me.use-case';

describe('GetMeUseCase', () => {
  const now = new Date('2026-04-01T00:00:00.000Z');
  const activeUser = new UserEntity('user-1', 'a@b.com', 'hash', true, now, now);

  function createUseCase(userRepository: Partial<UserRepository>): GetMeUseCase {
    return new GetMeUseCase({
      findById: jest.fn().mockResolvedValue(activeUser),
      ...userRepository,
    } as unknown as UserRepository);
  }

  it('returns profile for active user', async () => {
    const findById = jest.fn().mockResolvedValue(activeUser);
    const useCase = createUseCase({ findById });

    const result = await useCase.execute(new GetMeInput(activeUser.id));

    expect(findById).toHaveBeenCalledWith(activeUser.id);
    expect(result.id).toBe(activeUser.id);
    expect(result.email).toBe(activeUser.email);
    expect(result.isActive).toBe(true);
  });

  it('rejects when user is not found', async () => {
    const useCase = createUseCase({ findById: jest.fn().mockResolvedValue(null) });

    await expect(useCase.execute(new GetMeInput('missing'))).rejects.toThrow(UnauthorizedException);
    await expect(useCase.execute(new GetMeInput('missing'))).rejects.toThrow('User not found');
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
    const useCase = createUseCase({ findById: jest.fn().mockResolvedValue(inactive) });

    await expect(useCase.execute(new GetMeInput(activeUser.id))).rejects.toThrow(
      UnauthorizedException,
    );
    await expect(useCase.execute(new GetMeInput(activeUser.id))).rejects.toThrow(
      'User account is inactive',
    );
  });
});
