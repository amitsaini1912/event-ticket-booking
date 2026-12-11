import { Router } from 'express';
import { currentUser, requireAdmin } from '../middleware/auth';
import type { BookingService } from '../services/BookingService';
import type { EventService } from '../services/EventService';
import { validate } from '../validation/validate';
import {
  addSeatsSchema,
  bookingSchema,
  eventSchema,
  eventSearchSchema,
  eventUpdateSchema,
  idParamSchema,
} from '../validation/schemas';

/** Event routes. Authentication is applied by the caller; writes need admin. */
export function eventRoutes(events: EventService, bookings: BookingService): Router {
  const router = Router();
  const eventId = (raw: string) => validate(idParamSchema, raw);

  router.get('/', (_req, res) => {
    res.json(events.listUpcoming());
  });

  router.get('/search', (req, res) => {
    res.json(events.search(validate(eventSearchSchema, req.query)));
  });

  router.post('/', requireAdmin, (req, res) => {
    res.status(201).json(events.create(validate(eventSchema, req.body)));
  });

  router.put('/:id', requireAdmin, (req, res) => {
    res.json(events.update(eventId(req.params.id as string), validate(eventUpdateSchema, req.body)));
  });

  router.delete('/:id', requireAdmin, (req, res) => {
    events.delete(eventId(req.params.id as string));
    res.status(204).end();
  });

  router.post('/:id/book', (req, res) => {
    const { tickets } = validate(bookingSchema, req.body);
    res.status(201).json(bookings.book(currentUser(req).id, eventId(req.params.id as string), tickets));
  });

  router.post('/:id/add-seats', requireAdmin, (req, res) => {
    const { seats } = validate(addSeatsSchema, req.body);
    res.json(bookings.addSeats(eventId(req.params.id as string), seats));
  });

  return router;
}
