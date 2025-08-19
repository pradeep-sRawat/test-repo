import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { Container } from 'inversify';

import { config } from './config/env';
import { createLenderRoutes } from './routes/lenderRoutes';
import { requestLogger } from './middleware/requestLogger';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

export function createApp(container: Container): Application {
  const app = express();

  app.use(helmet(config.security.helmet));

  app.use(cors(config.cors));

  const limiter = rateLimit(config.rateLimit);
  app.use(limiter);

  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  app.use(requestLogger);

  app.use('/api/v1', createLenderRoutes(container));

  app.get('/', (req, res) => {
    res.json({
      service: 'lender-service',
      version: '1.0.0',
      status: 'running',
      timestamp: new Date().toISOString(),
      endpoints: [
        'POST /api/v1/checkApproval',
        'POST /api/v1/shareLead',
        'GET /api/v1/getScreenData/:lenderId/:status',
        'POST /api/v1/getScreenData/:lenderId/:status',
        'GET /api/v1/lenders',
        'GET /api/v1/health',
      ],
    });
  });

  app.use(notFoundHandler);

  app.use(errorHandler);

  return app;
}