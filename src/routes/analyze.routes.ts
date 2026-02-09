import { Router } from 'express';
import { AnalyzeController } from '../controllers/analyze.controller.js';
import { timeoutMiddleware } from '../middleware/timeout.middleware.js';

export function createAnalyzeRoutes(controller: AnalyzeController): Router {
  const router = Router();

  router.post('/analyze', timeoutMiddleware, (req, res, next) => {
    controller.analyze(req, res).catch(next);
  });

  router.get('/requests', (req, res, next) => {
    controller.getRequests(req, res).catch(next);
  });

  return router;
}
