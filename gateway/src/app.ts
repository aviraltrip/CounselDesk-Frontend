import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { NextFunction, Request, RequestHandler, Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as helmetNs from 'helmet';
import { pinoHttp } from 'pino-http';
import { config } from './config.js';
import { GatewayError, errEnvelope, okEnvelope } from './lib/envelope.js';
import { attachRequestId } from './middleware/auth.js';
import { createAdminRouter } from './routes/admin.js';
import { createAuthRouter } from './routes/auth.js';
import { createCatalogueRouter } from './routes/catalogue.js';
import { createStudentRouter } from './routes/student.js';

export function createApp() {
  const app = express();
  const allowedOrigins = config.CORS_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean);

  app.use(attachRequestId);
  const helmetMiddleware = (
    (helmetNs as unknown as { default?: () => RequestHandler }).default ??
    (helmetNs as unknown as () => RequestHandler)
  )();
  app.use(helmetMiddleware);
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin || allowedOrigins.includes(origin)) {
          return cb(null, true);
        }
        return cb(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());

  if (config.NODE_ENV !== 'test') {
    app.use(
      pinoHttp({
        redact: ['req.headers.cookie', 'req.headers.authorization', 'req.body.password', 'req.body.refreshToken'],
      }),
    );
  }

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.get('/health', (req, res) => {
    res.json(okEnvelope({ engine: 'e4', status: 'ok' }, req.requestId ?? 'health', 'e4'));
  });

  app.use('/api/auth', authLimiter, createAuthRouter());
  app.use('/api/catalogue', createCatalogueRouter());
  app.use('/api/student', createStudentRouter());
  app.use('/api/admin', createAdminRouter());

  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const rid = req.requestId ?? 'err';
    if (err instanceof GatewayError) {
      res.status(err.status).json(errEnvelope(err, rid));
      return;
    }
    const fallback = new GatewayError({
      status: 500,
      code: 'INTERNAL_ERROR',
      message: 'Unexpected gateway error',
      upstream: 'e4',
    });
    res.status(500).json(errEnvelope(fallback, rid));
  });

  return app;
}
