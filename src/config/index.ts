import { z } from 'zod';

const envSchema = z.object({
  PORT: z.string().default('3000').transform(Number),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  DATABASE_URL: z.string(),
  LLM_MODEL: z.string().default('onnx-community/Llama-3.2-3B-Instruct'),
  MAX_TEXT_LENGTH: z.string().default('1024').transform(Number),
  PROCESSING_TIMEOUT_MS: z.string().default('120000').transform(Number),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const config = parsed.data;
