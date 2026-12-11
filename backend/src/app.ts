import cors from 'cors';
import express, { type Express } from 'express';
import type Database from 'better-sqlite3';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requireAuth } from './middleware/auth';
import { UserRepository } from './repositories/UserRepository';
import { AuthService } from './services/AuthService';
import { authRoutes } from './routes/authRoutes';
import { eventRoutes } from './routes/eventRoutes';
import { EventRepository } from './repositories/EventRepository';
import { EventService } from './services/EventService';
import { BookingRepository } from './repositories/BookingRepository';
import { BookingService } from './services/BookingService';
import { bookingRoutes } from './routes/bookingRoutes';
import { systemClock, type Clock } from './types';

export interface AppDeps {
  db: Database.Database;
  jwtSecret: string;
  clock?: Clock;
  corsOrigin?: string;
}

/** Composition root: wires repositories -> services -> routes. */
export function createApp({ db, jwtSecret, clock = systemClock, corsOrigin }: AppDeps): Express {
  const authService = new AuthService(new UserRepository(db), jwtSecret);
  const eventRepository = new EventRepository(db);
  const eventService = new EventService(eventRepository, clock);
  const bookingService = new BookingService(db, eventRepository, new BookingRepository(db), clock);
  const authenticated = requireAuth(authService);

  const app = express();
  app.use(cors({ origin: corsOrigin ?? true }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
  app.use('/api/auth', authRoutes(authService));
  app.use('/api/events', authenticated, eventRoutes(eventService, bookingService));
  app.use('/api/bookings', authenticated, bookingRoutes(bookingService));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
