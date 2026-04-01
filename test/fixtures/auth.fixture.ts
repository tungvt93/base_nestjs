import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

/** Khớp với `prisma/seed.ts` — e2e deterministic khi DB đã migrate. */
export const E2E_SEED_EMAIL = 'admin@example.com';
export const E2E_SEED_PASSWORD = 'Password123!';

export async function resetAuthE2eState(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    const passwordHash = await bcrypt.hash(E2E_SEED_PASSWORD, 10);
    const user = await prisma.user.upsert({
      where: { email: E2E_SEED_EMAIL },
      update: {
        email: E2E_SEED_EMAIL,
        passwordHash,
        isActive: true,
      },
      create: {
        email: E2E_SEED_EMAIL,
        passwordHash,
        isActive: true,
      },
    });

    await prisma.refreshToken.deleteMany({
      where: { userId: user.id },
    });
  } finally {
    await prisma.$disconnect();
  }
}
