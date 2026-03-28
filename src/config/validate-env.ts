import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { EnvSchema } from './env.schema';

export function validateEnv(config: Record<string, unknown>) {
  const picked: Record<string, unknown> = {
    DATABASE_URL: config.DATABASE_URL,
    APP_PORT: config.APP_PORT,
    NODE_ENV: config.NODE_ENV,
    JWT_ACCESS_SECRET: config.JWT_ACCESS_SECRET,
    JWT_REFRESH_SECRET: config.JWT_REFRESH_SECRET,
    JWT_ACCESS_TTL_SECONDS: config.JWT_ACCESS_TTL_SECONDS,
    JWT_REFRESH_TTL_SECONDS: config.JWT_REFRESH_TTL_SECONDS,
    COOKIE_REFRESH_NAME: config.COOKIE_REFRESH_NAME,
    COOKIE_SECURE: config.COOKIE_SECURE,
  };

  const validated = plainToInstance(EnvSchema, picked, {
    enableImplicitConversion: false,
  });

  const errors = validateSync(validated, {
    whitelist: true,
    forbidNonWhitelisted: false,
  });

  if (errors.length) {
    const message = errors
      .map((e) => {
        const constraints = e.constraints
          ? Object.values(e.constraints).join(', ')
          : 'Invalid value';
        return `${e.property}: ${constraints}`;
      })
      .join('; ');
    throw new Error(`ENV validation failed: ${message}`);
  }

  return validated;
}
