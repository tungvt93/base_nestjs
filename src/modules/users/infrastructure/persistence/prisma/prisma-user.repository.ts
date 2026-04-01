import { Injectable } from '@nestjs/common';
import { User } from '@prisma/client';
import { PrismaService } from '../../../../../database/prisma.service';
import { UserEntity } from '../../../domain/entities/user.entity';
import { UserRepository } from '../../../domain/repositories/user.repository';

@Injectable()
export class PrismaUserRepository extends UserRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findById(id: string): Promise<UserEntity | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row ? this.toEntity(row) : null;
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    const row = await this.prisma.user.findUnique({ where: { email } });
    return row ? this.toEntity(row) : null;
  }

  async save(user: UserEntity): Promise<UserEntity> {
    const row = await this.prisma.user.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        email: user.email,
        passwordHash: user.passwordHash,
        isActive: user.isActive,
      },
      update: {
        email: user.email,
        passwordHash: user.passwordHash,
        isActive: user.isActive,
      },
    });
    return this.toEntity(row);
  }

  private toEntity(row: User): UserEntity {
    return new UserEntity(
      row.id,
      row.email,
      row.passwordHash,
      row.isActive,
      row.createdAt,
      row.updatedAt,
    );
  }
}
