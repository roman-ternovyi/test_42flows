import { Request, Response, NextFunction } from 'express';
import { config } from '../config/index.js';

export const timeoutMiddleware = (req: Request, res: Response, next: NextFunction) => {
  res.setTimeout(config.PROCESSING_TIMEOUT_MS, () => {
    if (!res.headersSent) {
      res.status(504).json({
        success: false,
        error: 'Час обробки запиту вичерпано',
        details: `Перевищено ліміт часу ${config.PROCESSING_TIMEOUT_MS}мс`,
      });
    }
  });
  next();
};
