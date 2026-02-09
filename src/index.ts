import express from 'express';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { config } from './config/index.js';
import { LLMService } from './services/llm.service.js';
import { ExtractionService } from './services/extraction.service.js';
import { EChartsService } from './services/echarts.service.js';
import { RequestRepository } from './repositories/request.repository.js';
import { AnalyzeController } from './controllers/analyze.controller.js';
import { createAnalyzeRoutes } from './routes/analyze.routes.js';
import { errorMiddleware } from './middleware/error.middleware.js';
import { Logger } from './utils/logger.js';

async function bootstrap(): Promise<void> {
  Logger.info('Starting ECharts LLM API...');

  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });
  await prisma.$connect();
  Logger.info('Database connected');

  const llmService = LLMService.getInstance();
  Logger.info('Initializing LLM model (this may take a while)');
  await llmService.initialize();

  const extractionService = new ExtractionService(llmService);
  const echartsService = new EChartsService();
  const requestRepository = new RequestRepository(prisma);

  const analyzeController = new AnalyzeController(
    extractionService,
    echartsService,
    requestRepository,
  );

  const app = express();
  app.use(express.json());

  app.use('/api', createAnalyzeRoutes(analyzeController));

  app.use(errorMiddleware);

  app.listen(config.PORT, () => {
    Logger.info(`Server running on http://localhost:${config.PORT}`);
    Logger.info('API endpoints:', {
      analyze: 'POST /api/analyze',
      requests: 'GET /api/requests',
      requestById: 'GET /api/requests/:id',
    });
  });

  const shutdown = async () => {
    Logger.info('Shutting down...');
    await prisma.$disconnect();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((error) => {
  Logger.error('Failed to start server', error);
  process.exit(1);
});
