import { z } from 'zod';

export const envValidationSchema = z.object({
  PORT: z.string().optional().default('3000'),
  // Database
  DB_HOST: z.string().min(1),
  DB_PORT: z.string().regex(/^\d+$/).default('5432'),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().min(1),
  DB_NAME: z.string().min(1),
  DB_SSL: z.enum(['true', 'false']).default('false'),
  // JWT
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRATION: z.string().min(1),
  // Mail
  MAIL_HOST: z.string().optional(),
  MAIL_PORT: z.string().regex(/^\d+$/).optional(),
  MAIL_SECURE: z.enum(['true', 'false']).optional(),
  MAIL_USER: z.string().optional(),
  MAIL_PASSWORD: z.string().optional(),
  MAIL_FROM_NAME: z.string().optional(),
  MAIL_FROM_ADDRESS: z.string().optional(),
});

export function validateEnv(config: Record<string, unknown>) {
  const result = envValidationSchema.safeParse(config);

  if (!result.success) {
    console.error('❌ Invalid environment variables:', result.error.format());
    throw new Error('Invalid environment variables');
  }

  return result.data;
}
