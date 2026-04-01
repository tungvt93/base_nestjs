import { Injectable } from '@nestjs/common';
import { Prisma, RefreshToken } from '@prisma/client';
import { PrismaService } from '../../../../../database/prisma.service';
import { RefreshTokenNotActiveError } from '../../../domain/errors/refresh-token-not-active.error';
import { RefreshTokenEntity } from '../../../domain/entities/refresh-token.entity';
import { RefreshTokenRepository } from '../../../domain/repositories/refresh-token.repository';

@Injectable()
export class PrismaRefreshTokenRepository extends RefreshTokenRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async replaceForUser(userId: string, entity: RefreshTokenEntity): Promise<RefreshTokenEntity> {
    return this.prisma.$transaction(async (tx) => {
      await this.lockUserRow(tx, userId);

      await tx.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
      const row = await tx.refreshToken.create({
        data: {
          id: entity.id,
          jti: entity.jti,
          userId: entity.userId,
          tokenHash: entity.tokenHash,
          expiresAt: entity.expiresAt,
          revokedAt: null,
          createdAt: entity.createdAt,
        },
      });
      return this.toEntity(row);
    });
  }

  async rotate(currentJti: string, entity: RefreshTokenEntity): Promise<RefreshTokenEntity> {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.refreshToken.findFirst({
        where: { jti: currentJti, revokedAt: null },
        select: { userId: true },
      });
      if (!current) {
        throw new RefreshTokenNotActiveError(currentJti);
      }

      await this.lockUserRow(tx, current.userId);

      const activeCurrent = await tx.refreshToken.findFirst({
        where: { jti: currentJti, revokedAt: null },
        select: { userId: true },
      });
      if (!activeCurrent) {
        throw new RefreshTokenNotActiveError(currentJti);
      }

      const revokedAt = new Date();

      await tx.refreshToken.updateMany({
        where: { userId: activeCurrent.userId, revokedAt: null },
        data: { revokedAt },
      });

      const row = await tx.refreshToken.create({
        data: {
          id: entity.id,
          jti: entity.jti,
          userId: entity.userId,
          tokenHash: entity.tokenHash,
          expiresAt: entity.expiresAt,
          revokedAt: null,
          createdAt: entity.createdAt,
        },
      });
      return this.toEntity(row);
    });
  }

  async findActiveByJti(jti: string): Promise<RefreshTokenEntity | null> {
    const row = await this.prisma.refreshToken.findFirst({
      where: { jti, revokedAt: null },
    });
    return row ? this.toEntity(row) : null;
  }

  async revokeByJti(jti: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { jti, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private toEntity(row: RefreshToken): RefreshTokenEntity {
    return new RefreshTokenEntity(
      row.id,
      row.jti,
      row.userId,
      row.tokenHash,
      row.expiresAt,
      row.revokedAt,
      row.createdAt,
    );
  }

  private async lockUserRow(tx: Prisma.TransactionClient, userId: string): Promise<void> {
    await tx.$queryRaw`SELECT id FROM "users" WHERE id = ${userId} FOR UPDATE`;
  }
}
