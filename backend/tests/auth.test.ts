import request from 'supertest';
import { setup, registerUser } from './helpers';

describe('Auth API', () => {
  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a token with the public user profile', async () => {
      const { app } = setup();
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Amit', email: 'amit@test.com', password: 'secret123' });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toEqual({ id: expect.any(Number), name: 'Amit', email: 'amit@test.com', role: 'user' });
      expect(res.body.user.password).toBeUndefined();
    });

    it('stores a hashed password, never the plain text', async () => {
      const { app, db } = setup();
      await registerUser(app, 'hash@test.com');
      const row = db.prepare('SELECT password_hash FROM users WHERE email = ?').get('hash@test.com') as { password_hash: string };
      expect(row.password_hash).not.toBe('secret123');
      expect(row.password_hash.startsWith('$2')).toBe(true);
    });

    it('treats emails case-insensitively and rejects duplicates with 409', async () => {
      const { app } = setup();
      await registerUser(app, 'dup@test.com');
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Again', email: 'DUP@test.com', password: 'secret123' });
      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already registered/i);
    });

    it.each([
      [{ email: 'a@test.com', password: 'secret123' }, 'missing name'],
      [{ name: 'A', email: 'not-an-email', password: 'secret123' }, 'invalid email'],
      [{ name: 'A', email: 'a@test.com', password: '123' }, 'short password'],
    ])('rejects invalid input (%j - %s) with 400', async (body: object, _reason: string) => {
      const { app } = setup();
      const res = await request(app).post('/api/auth/register').send(body);
      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
    });

    it('never lets a client register itself as admin', async () => {
      const { app } = setup();
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Sneaky', email: 'sneaky@test.com', password: 'secret123', role: 'admin' });
      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in with correct credentials', async () => {
      const { app } = setup();
      await registerUser(app, 'login@test.com');
      const res = await request(app).post('/api/auth/login').send({ email: 'login@test.com', password: 'secret123' });
      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user.email).toBe('login@test.com');
    });

    it('rejects a wrong password with 401 and a generic message', async () => {
      const { app } = setup();
      await registerUser(app, 'login@test.com');
      const res = await request(app).post('/api/auth/login').send({ email: 'login@test.com', password: 'wrong-pass' });
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid email or password');
    });

    it('rejects an unknown email with the same 401 message', async () => {
      const { app } = setup();
      const res = await request(app).post('/api/auth/login').send({ email: 'ghost@test.com', password: 'secret123' });
      expect(res.status).toBe(401);
      expect(res.body.error).toBe('Invalid email or password');
    });
  });

  describe('Protected routes', () => {
    it('return 401 without a token', async () => {
      const { app } = setup();
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('return 401 with a malformed or forged token', async () => {
      const { app } = setup();
      const res = await request(app).get('/api/events').set('Authorization', 'Bearer not.a.real.token');
      expect(res.status).toBe(401);
    });
  });
});
