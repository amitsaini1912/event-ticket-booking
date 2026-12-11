import request from 'supertest';
import { auth, registerAdmin, registerUser, sampleEvent, setup, type TestContext } from './helpers';

describe('Events API', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    ctx = setup();
    adminToken = await registerAdmin(ctx);
    userToken = await registerUser(ctx.app);
  });

  const createEvent = (overrides = {}, token = adminToken) =>
    request(ctx.app).post('/api/events').set(auth(token)).send(sampleEvent(overrides));

  describe('POST /api/events', () => {
    it('lets an admin create an event with all required fields', async () => {
      const res = await createEvent();
      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        id: expect.any(Number),
        code: 'ROCK-2027',
        name: 'Rock Night',
        venue: 'Jaipur Arena',
        category: 'concert',
        dateTime: '2027-02-15T18:30:00.000Z',
        ticketPrice: 499,
        seatsAvailable: 100,
      });
    });

    it('forbids regular users (403)', async () => {
      const res = await createEvent({}, userToken);
      expect(res.status).toBe(403);
    });

    it('rejects a duplicate event code with 409 and a clear message', async () => {
      await createEvent();
      const res = await createEvent({ name: 'Another show' });
      expect(res.status).toBe(409);
      expect(res.body.error).toBe('Event code "ROCK-2027" already exists');
    });

    it('treats event codes case-insensitively for uniqueness', async () => {
      await createEvent({ code: 'abc-1' });
      const res = await createEvent({ code: 'ABC-1' });
      expect(res.status).toBe(409);
    });

    it.each([
      ['category', { category: 'circus' }],
      ['ticketPrice', { ticketPrice: -1 }],
      ['seatsAvailable', { seatsAvailable: 1.5 }],
      ['seatsAvailable', { seatsAvailable: -3 }],
      ['dateTime', { dateTime: 'next friday' }],
      ['name', { name: '' }],
      ['code', { code: '' }],
    ])('rejects invalid %s with 400', async (field, overrides) => {
      const res = await createEvent(overrides);
      expect(res.status).toBe(400);
      expect(res.body.error).toContain(field);
    });
  });

  describe('GET /api/events', () => {
    it('lists only upcoming events, soonest first', async () => {
      await createEvent({ code: 'LATER', dateTime: '2027-06-01T10:00:00.000Z' });
      await createEvent({ code: 'SOON', dateTime: '2027-01-05T10:00:00.000Z' });
      await createEvent({ code: 'PAST', dateTime: '2026-12-01T10:00:00.000Z' });

      const res = await request(ctx.app).get('/api/events').set(auth(userToken));
      expect(res.status).toBe(200);
      expect(res.body.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await createEvent({ code: 'C1', name: 'Arijit Live', venue: 'Jaipur Arena', category: 'concert', ticketPrice: 1500, dateTime: '2027-02-01T18:00:00.000Z' });
      await createEvent({ code: 'C2', name: 'Tech Summit', venue: 'Delhi Expo', category: 'conference', ticketPrice: 300, dateTime: '2027-03-01T09:00:00.000Z' });
      await createEvent({ code: 'C3', name: 'IPL Final', venue: 'Jaipur Stadium', category: 'sports', ticketPrice: 800, dateTime: '2027-05-20T14:00:00.000Z' });
    });

    const search = (query: Record<string, string>) =>
      request(ctx.app).get('/api/events/search').query(query).set(auth(userToken));
    const codes = (res: request.Response) => res.body.map((e: { code: string }) => e.code);

    it('matches name partially and case-insensitively', async () => {
      expect(codes(await search({ name: 'arijit' }))).toEqual(['C1']);
    });

    it('filters by venue', async () => {
      expect(codes(await search({ venue: 'jaipur' }))).toEqual(['C1', 'C3']);
    });

    it('filters by category', async () => {
      expect(codes(await search({ category: 'conference' }))).toEqual(['C2']);
    });

    it('filters by date range (inclusive)', async () => {
      const res = await search({ from: '2027-02-01T00:00:00.000Z', to: '2027-03-31T23:59:59.000Z' });
      expect(codes(res)).toEqual(['C1', 'C2']);
    });

    it('filters by price range (inclusive)', async () => {
      expect(codes(await search({ minPrice: '300', maxPrice: '800' }))).toEqual(['C2', 'C3']);
    });

    it('combines filters', async () => {
      expect(codes(await search({ venue: 'jaipur', maxPrice: '1000' }))).toEqual(['C3']);
    });

    it('rejects an invalid price filter with 400', async () => {
      const res = await search({ minPrice: 'cheap' });
      expect(res.status).toBe(400);
    });

    it('rejects a min price greater than the max price', async () => {
      const res = await search({ minPrice: '900', maxPrice: '100' });
      expect(res.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('lets an admin update some fields and keeps the rest', async () => {
      const { body: created } = await createEvent();
      const res = await request(ctx.app)
        .put(`/api/events/${created.id}`)
        .set(auth(adminToken))
        .send({ name: 'Rock Night Reloaded', ticketPrice: 599 });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: created.id, name: 'Rock Night Reloaded', ticketPrice: 599, venue: 'Jaipur Arena' });
    });

    it('rejects changing the code to one used by another event (409)', async () => {
      await createEvent({ code: 'TAKEN' });
      const { body: other } = await createEvent({ code: 'MINE' });
      const res = await request(ctx.app).put(`/api/events/${other.id}`).set(auth(adminToken)).send({ code: 'taken' });
      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already exists/);
    });

    it('allows an event to keep its own code', async () => {
      const { body: created } = await createEvent();
      const res = await request(ctx.app).put(`/api/events/${created.id}`).set(auth(adminToken)).send({ code: 'ROCK-2027' });
      expect(res.status).toBe(200);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).put('/api/events/999').set(auth(adminToken)).send({ name: 'x' });
      expect(res.status).toBe(404);
    });

    it('forbids regular users', async () => {
      const { body: created } = await createEvent();
      const res = await request(ctx.app).put(`/api/events/${created.id}`).set(auth(userToken)).send({ name: 'x' });
      expect(res.status).toBe(403);
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('lets an admin delete an event', async () => {
      const { body: created } = await createEvent();
      const res = await request(ctx.app).delete(`/api/events/${created.id}`).set(auth(adminToken));
      expect(res.status).toBe(204);
      const list = await request(ctx.app).get('/api/events').set(auth(userToken));
      expect(list.body).toEqual([]);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await request(ctx.app).delete('/api/events/999').set(auth(adminToken));
      expect(res.status).toBe(404);
    });

    it('forbids regular users', async () => {
      const { body: created } = await createEvent();
      const res = await request(ctx.app).delete(`/api/events/${created.id}`).set(auth(userToken));
      expect(res.status).toBe(403);
    });
  });
});
