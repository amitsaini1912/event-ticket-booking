import request from 'supertest';
import { setup } from './helpers';

describe('App-level behaviour', () => {
  it('exposes a health check', async () => {
    const res = await request(setup().app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(setup().app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('Route not found');
  });

  it('returns 400 for a malformed JSON body', async () => {
    const res = await request(setup().app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Malformed JSON body');
  });

  it('rejects a non-numeric id with 400', async () => {
    const ctx = setup();
    const reg = await request(ctx.app).post('/api/auth/register').send({ name: 'A', email: 'a@test.com', password: 'secret123' });
    const res = await request(ctx.app).post('/api/bookings/abc/cancel').set('Authorization', `Bearer ${reg.body.token}`);
    expect(res.status).toBe(400);
  });
});
