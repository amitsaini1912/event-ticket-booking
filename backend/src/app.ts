import cors from 'cors';
import express, { type Express } from 'express';
import type Database from 'better-sqlite3';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requireAuth } from './middleware/auth';
import { UserRepository } from './repositories/UserRepository';
import { AuthService } from './services/AuthService';
import { authRoutes } from './routes/authRoutes';
import { systemClock, type Clock } from './types';

export interface AppDeps {
  db: Database.Database;
  jwtSecret: string;
  clock?: Clock;
  corsOrigin?: string;
}

/** Composition root: wires repositories -> services -> routes. */
export function createApp({ db, jwtSecret, corsOrigin }: AppDeps): Express {
  const authService = new AuthService(new UserRepository(db), jwtSecret);

  const app = express();
  app.use(cors({ origin: corsOrigin ?? true }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(authService));
  app.use('/api/events', requireAuth(authService), (_req, res) => res.json([]));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
