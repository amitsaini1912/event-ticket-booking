import { Router } from 'express';
import { currentUser } from '../middleware/auth';
import type { BookingService } from '../services/BookingService';
import { validate } from '../validation/validate';
import { idParamSchema } from '../validation/schemas';

/** /api/bookings — the logged-in user's own bookings. */
export function bookingRoutes(bookings: BookingService): Router {
  const router = Router();

  router.get('/me', (req, res) => {
    res.json(bookings.listForUser(currentUser(req).id));
  });

  router.post('/:id/cancel', (req, res) => {
    const bookingId = validate(idParamSchema, req.params.id);
    res.json(bookings.cancel(currentUser(req).id, bookingId));
  });

  return router;
}
