/**
 * Bắt buộc cho Jest/e2e: ConfigModule validate env trước khi AppModule khởi tạo.
 */
Object.assign(process.env, {
  NODE_ENV: process.env.NODE_ENV ?? 'test',
  PORT: process.env.PORT ?? '3000',
  DATABASE_URL:
    process.env.DATABASE_URL ??
    'postgresql://postgres:postgres@127.0.0.1:5432/base_nestjs?schema=public',
  REDIS_URL: process.env.REDIS_URL ?? 'redis://127.0.0.1:6379',
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET ?? '01234567890123456789012345678901',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET ?? '11234567890123456789012345678901',
  QUEUE_DISABLED: process.env.QUEUE_DISABLED ?? 'true',
});
