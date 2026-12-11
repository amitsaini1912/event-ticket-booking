import { Router } from 'express';
import { requireAdmin } from '../middleware/auth';
import type { EventService } from '../services/EventService';
import { validate } from '../validation/validate';
import { eventSchema, eventSearchSchema, eventUpdateSchema, idParamSchema } from '../validation/schemas';

/** Event routes. Authentication is applied by the caller; writes need admin. */
export function eventRoutes(events: EventService): Router {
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

  return router;
}
