import { plainToInstance, Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

enum NodeEnv {
  development = 'development',
  production = 'production',
  test = 'test',
}

function toOptionalInt(value: unknown): unknown {
  if (value === undefined || value === '') {
    return undefined;
  }
  const parsed = parseInt(String(value), 10);
  return Number.isNaN(parsed) ? value : parsed;
}

function toOptionalBoolean(value: unknown): unknown {
  if (value === undefined || value === '') {
    return undefined;
  }
  if (typeof value === 'boolean') {
    return value;
  }
  if (value === 'true' || value === '1') {
    return true;
  }
  if (value === 'false' || value === '0') {
    return false;
  }
  return value;
}

class EnvironmentVariables {
  @IsEnum(NodeEnv)
  NODE_ENV!: NodeEnv;

  @Transform(({ value }) => {
    const n = parseInt(String(value), 10);
    return Number.isNaN(n) ? value : n;
  })
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT!: number;

  @IsString()
  @MinLength(1)
  DATABASE_URL!: string;

  @IsString()
  @MinLength(1)
  REDIS_URL!: string;

  @IsString()
  @MinLength(32)
  JWT_ACCESS_SECRET!: string;

  @IsString()
  @MinLength(32)
  JWT_REFRESH_SECRET!: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  APP_NAME?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  JWT_ACCESS_EXPIRES_IN?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  JWT_REFRESH_EXPIRES_IN?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  QUEUE_PREFIX?: string;

  @Transform(({ value }) => toOptionalInt(value))
  @IsOptional()
  @IsInt()
  @Min(1)
  QUEUE_CONCURRENCY?: number;

  @Transform(({ value }) => toOptionalBoolean(value))
  @IsOptional()
  @IsBoolean()
  QUEUE_DISABLED?: boolean;

  @Transform(({ value }) => toOptionalBoolean(value))
  @IsOptional()
  @IsBoolean()
  SWAGGER_ENABLED?: boolean;

  @IsOptional()
  @IsString()
  @MinLength(1)
  SWAGGER_TITLE?: string;

  @IsOptional()
  @IsString()
  SWAGGER_DESCRIPTION?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  SWAGGER_VERSION?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  SWAGGER_PATH?: string;
}

export function validate(config: Record<string, unknown>): Record<string, unknown> {
  const validated = plainToInstance(EnvironmentVariables, config);
  const errors = validateSync(validated, {
    forbidUnknownValues: false,
    skipMissingProperties: false,
  });
  if (errors.length > 0) {
    const messages = errors.map((e) => Object.values(e.constraints ?? {}).join(', ')).join('; ');
    throw new Error(`Environment validation failed: ${messages}`);
  }
  return {
    ...config,
    NODE_ENV: validated.NODE_ENV,
    PORT: String(validated.PORT),
    DATABASE_URL: validated.DATABASE_URL,
    REDIS_URL: validated.REDIS_URL,
    JWT_ACCESS_SECRET: validated.JWT_ACCESS_SECRET,
    JWT_REFRESH_SECRET: validated.JWT_REFRESH_SECRET,
    APP_NAME: validated.APP_NAME,
    JWT_ACCESS_EXPIRES_IN: validated.JWT_ACCESS_EXPIRES_IN,
    JWT_REFRESH_EXPIRES_IN: validated.JWT_REFRESH_EXPIRES_IN,
    QUEUE_PREFIX: validated.QUEUE_PREFIX,
    QUEUE_CONCURRENCY:
      validated.QUEUE_CONCURRENCY !== undefined ? String(validated.QUEUE_CONCURRENCY) : undefined,
    QUEUE_DISABLED:
      validated.QUEUE_DISABLED !== undefined ? String(validated.QUEUE_DISABLED) : undefined,
    SWAGGER_ENABLED:
      validated.SWAGGER_ENABLED !== undefined ? String(validated.SWAGGER_ENABLED) : undefined,
    SWAGGER_TITLE: validated.SWAGGER_TITLE,
    SWAGGER_DESCRIPTION: validated.SWAGGER_DESCRIPTION,
    SWAGGER_VERSION: validated.SWAGGER_VERSION,
    SWAGGER_PATH: validated.SWAGGER_PATH,
  };
}
