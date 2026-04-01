import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UserRepository } from '../../../users/domain/repositories/user.repository';
import { GetMeInput } from '../dto/get-me.input';
import { MeOutput } from '../dto/me.output';

@Injectable()
export class GetMeUseCase {
  constructor(private readonly userRepository: UserRepository) {}

  async execute(input: GetMeInput): Promise<MeOutput> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }
    if (!user.isActive) {
      throw new UnauthorizedException('User account is inactive');
    }

    return new MeOutput(user.id, user.email, user.isActive);
  }
}
