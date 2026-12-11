import { AppError } from '../errors/AppError';
import type { Event, EventRepository } from '../repositories/EventRepository';
import type { Clock } from '../types';
import type { EventInput, EventSearch, EventUpdate } from '../validation/schemas';

export class EventService {
  constructor(private readonly events: EventRepository, private readonly clock: Clock) {}

  listUpcoming(): Event[] {
    return this.events.search(this.clock.now());
  }

  search(filters: EventSearch): Event[] {
    return this.events.search(this.clock.now(), filters);
  }

  getById(id: number): Event {
    const event = this.events.findById(id);
    if (!event) throw AppError.notFound(`Event ${id} not found`);
    return event;
  }

  create(input: EventInput): Event {
    this.assertCodeAvailable(input.code);
    return this.events.create(input);
  }

  update(id: number, changes: EventUpdate): Event {
    const existing = this.getById(id);
    if (changes.code !== undefined) this.assertCodeAvailable(changes.code, id);
    return this.events.update(id, { ...existing, ...changes });
  }

  delete(id: number): void {
    if (!this.events.delete(id)) throw AppError.notFound(`Event ${id} not found`);
  }

  private assertCodeAvailable(code: string, ignoreEventId?: number): void {
    const clash = this.events.findByCode(code);
    if (clash && clash.id !== ignoreEventId) {
      throw AppError.conflict(`Event code "${code}" already exists`);
    }
  }
}
