import request from 'supertest';
import { auth, NOW, registerAdmin, registerUser, sampleEvent, setup, type TestContext } from './helpers';

describe('Bookings API', () => {
  let ctx: TestContext;
  let adminToken: string;
  let userToken: string;
  let otherToken: string;
  let eventId: number;

  beforeEach(async () => {
    ctx = setup();
    adminToken = await registerAdmin(ctx);
    userToken = await registerUser(ctx.app, 'user@test.com');
    otherToken = await registerUser(ctx.app, 'other@test.com');
    const res = await request(ctx.app)
      .post('/api/events')
      .set(auth(adminToken))
      .send(sampleEvent({ ticketPrice: 250, seatsAvailable: 10 }));
    eventId = res.body.id;
  });

  const book = (tickets: unknown, token = userToken, id = eventId) =>
    request(ctx.app).post(`/api/events/${id}/book`).set(auth(token)).send({ tickets });
  const seatsLeft = async () =>
    (ctx.db.prepare('SELECT seats_available AS s FROM events WHERE id = ?').get(eventId) as { s: number }).s;

  describe('POST /api/events/:id/book', () => {
    it('books tickets, stores the booking record and decreases seats', async () => {
      const res = await book(3);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        id: expect.any(Number),
        eventId,
        tickets: 3,
        totalPrice: 750,
        status: 'confirmed',
        bookedAt: NOW.toISOString(),
      });
      expect(res.body.event).toMatchObject({ id: eventId, name: 'Rock Night' });
      expect(await seatsLeft()).toBe(7);
    });

    it('allows booking exactly the remaining seats', async () => {
      expect((await book(10)).status).toBe(201);
      expect(await seatsLeft()).toBe(0);
    });

    it.each([[0], [-2], [1.5], ['2'], [null], [undefined]])(
      'rejects an invalid ticket count (%p) and leaves seats unchanged',
      async (tickets) => {
        const res = await book(tickets);
        expect(res.status).toBe(400);
        expect(res.body.error).toMatch(/tickets/i);
        expect(await seatsLeft()).toBe(10);
      },
    );

    it('rejects more tickets than seats available and leaves seats unchanged', async () => {
      const res = await book(11);
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Only 10 seat(s) available');
      expect(await seatsLeft()).toBe(10);
    });

    it('rejects booking a sold-out event', async () => {
      await book(10);
      const res = await book(1, otherToken);
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/sold out/i);
    });

    it('rejects booking an event that has already started', async () => {
      ctx.clock.advanceTo(new Date('2027-02-15T18:30:00.000Z'));
      const res = await book(1);
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already started/i);
      expect(await seatsLeft()).toBe(10);
    });

    it('locks in the ticket price at the time of booking', async () => {
      await book(2);
      await request(ctx.app).put(`/api/events/${eventId}`).set(auth(adminToken)).send({ ticketPrice: 999 });
      const res = await request(ctx.app).get('/api/bookings/me').set(auth(userToken));
      expect(res.body[0].totalPrice).toBe(500);
    });

    it('returns 404 for an unknown event', async () => {
      const res = await book(1, userToken, 999);
      expect(res.status).toBe(404);
    });

    it('requires authentication', async () => {
      const res = await request(ctx.app).post(`/api/events/${eventId}/book`).send({ tickets: 1 });
      expect(res.status).toBe(401);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    const addSeats = (seats: unknown, token = adminToken, id = eventId) =>
      request(ctx.app).post(`/api/events/${id}/add-seats`).set(auth(token)).send({ seats });

    it('lets an admin add seats', async () => {
      const res = await addSeats(50);
      expect(res.status).toBe(200);
      expect(res.body.seatsAvailable).toBe(60);
    });

    it('forbids regular users', async () => {
      expect((await addSeats(5, userToken)).status).toBe(403);
      expect(await seatsLeft()).toBe(10);
    });

    it.each([[0], [-5], [2.5], ['10']])('rejects an invalid seat count (%p)', async (seats) => {
      const res = await addSeats(seats);
      expect(res.status).toBe(400);
      expect(await seatsLeft()).toBe(10);
    });

    it('returns 404 for an unknown event', async () => {
      expect((await addSeats(5, adminToken, 999)).status).toBe(404);
    });
  });

  describe('GET /api/bookings/me', () => {
    it("lists only the logged-in user's bookings, newest first", async () => {
      await book(1);
      ctx.clock.advanceTo(new Date('2027-01-02T10:00:00.000Z'));
      await book(2);
      await book(4, otherToken);

      const res = await request(ctx.app).get('/api/bookings/me').set(auth(userToken));
      expect(res.status).toBe(200);
      expect(res.body.map((b: { tickets: number }) => b.tickets)).toEqual([2, 1]);
      expect(res.body[0].event).toMatchObject({ id: eventId, name: 'Rock Night' });
    });

    it('returns an empty list when the user has no bookings', async () => {
      const res = await request(ctx.app).get('/api/bookings/me').set(auth(userToken));
      expect(res.body).toEqual([]);
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    const cancel = (bookingId: number, token = userToken) =>
      request(ctx.app).post(`/api/bookings/${bookingId}/cancel`).set(auth(token));

    it('cancels the booking and returns its tickets to the event', async () => {
      const { body: booking } = await book(4);
      expect(await seatsLeft()).toBe(6);

      const res = await cancel(booking.id);
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('cancelled');
      expect(res.body.cancelledAt).toBe(NOW.toISOString());
      expect(await seatsLeft()).toBe(10);
    });

    it('cannot be cancelled twice', async () => {
      const { body: booking } = await book(4);
      await cancel(booking.id);
      const res = await cancel(booking.id);
      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already cancelled/i);
      expect(await seatsLeft()).toBe(10);
    });

    it('only the user who made the booking can cancel it', async () => {
      const { body: booking } = await book(4);
      const res = await cancel(booking.id, otherToken);
      expect(res.status).toBe(403);
      expect(await seatsLeft()).toBe(6);
    });

    it('not even an admin can cancel someone else\'s booking', async () => {
      const { body: booking } = await book(4);
      expect((await cancel(booking.id, adminToken)).status).toBe(403);
    });

    it('cannot be cancelled once the event has started', async () => {
      const { body: booking } = await book(4);
      ctx.clock.advanceTo(new Date('2027-02-15T19:00:00.000Z'));
      const res = await cancel(booking.id);
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/already started/i);
      expect(await seatsLeft()).toBe(6);
    });

    it('returns 404 for an unknown booking', async () => {
      expect((await cancel(999)).status).toBe(404);
    });
  });
});
