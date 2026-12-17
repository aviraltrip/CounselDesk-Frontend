import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CORS_ORIGINS: z.string().default('http://localhost:5173'),
  SESSION_SECRET: z.string().min(16).default('dev-session-secret-change-in-prod'),
  E1_BASE_URL: z.string().url().default('http://localhost:10000'),
  E2_BASE_URL: z.string().url().default('http://localhost:8080'),
  E3_BASE_URL: z.string().url().default('https://dsa-engine.onrender.com'),
  INTERNAL_API_TOKEN: z.string().default('dev-internal-token'),
  E2_MODE: z.enum(['live', 'fake']).default('live'),
  SESSION_STORE_PATH: z.string().optional(),
});

export type GatewayConfig = z.infer<typeof envSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): GatewayConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    throw new Error(`Invalid gateway configuration: ${parsed.error.issues.map((i) => i.path.join('.')).join(', ')}`);
  }
  return parsed.data;
}

export const config = loadConfig();
