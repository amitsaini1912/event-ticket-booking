import request from 'supertest';
import type { Express } from 'express';
import type Database from 'better-sqlite3';
import { createApp } from '../src/app';
import { createDatabase } from '../src/db/database';

/** A clock whose time can be moved forward inside a test. */
export class FakeClock {
  constructor(public current: Date) {}
  now(): Date {
    return this.current;
  }
  advanceTo(date: Date): void {
    this.current = date;
  }
}

export interface TestContext {
  app: Express;
  db: Database.Database;
  clock: FakeClock;
}

export const NOW = new Date('2027-01-01T10:00:00.000Z');

export function setup(now: Date = NOW): TestContext {
  const db = createDatabase(':memory:');
  const clock = new FakeClock(now);
  const app = createApp({ db, jwtSecret: 'test-secret', clock });
  return { app, db, clock };
}

export async function registerUser(
  app: Express,
  email = 'user@test.com',
  name = 'Test User',
  password = 'secret123',
): Promise<string> {
  const res = await request(app).post('/api/auth/register').send({ name, email, password });
  if (res.status !== 201) throw new Error(`register failed: ${JSON.stringify(res.body)}`);
  return res.body.token as string;
}

export async function registerAdmin(ctx: TestContext, email = 'admin@test.com'): Promise<string> {
  await registerUser(ctx.app, email, 'Admin');
  ctx.db.prepare("UPDATE users SET role = 'admin' WHERE email = ?").run(email);
  const res = await request(ctx.app).post('/api/auth/login').send({ email, password: 'secret123' });
  return res.body.token as string;
}

export const sampleEvent = (overrides: Record<string, unknown> = {}) => ({
  code: 'ROCK-2027',
  name: 'Rock Night',
  venue: 'Jaipur Arena',
  category: 'concert',
  dateTime: '2027-02-15T18:30:00.000Z',
  ticketPrice: 499,
  seatsAvailable: 100,
  ...overrides,
});

export const auth = (token: string) => ({ Authorization: `Bearer ${token}` });
