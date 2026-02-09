import { z } from 'zod';
import { config } from '../config/index.js';
import { CHART_TYPES } from '../types/index.js';

export const analyzeSchema = z.object({
  text: z
    .string({
      required_error: 'Поле "text" є обов\'язковим',
      invalid_type_error: 'Поле "text" повинно бути рядком',
    })
    .max(config.MAX_TEXT_LENGTH, {
      message: `Максимальна довжина тексту: ${config.MAX_TEXT_LENGTH} символів`,
    }),
});

export const requestsQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  chartType: z.enum(CHART_TYPES as [string, ...string[]]).optional(),
  success: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => (val === undefined ? undefined : val === 'true')),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
});
